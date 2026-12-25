import {
  ApiError,
  type ApiErrorCode,
  type UserId,
  type UserRole,
} from "../../../contracts";
import type { OperationName } from "../../../ports";
import { createState } from "../fixtures/scenarios";
import { DEFAULT_SEED } from "../fixtures/seed";

import { ClockService } from "./clock";
import {
  createQueue,
  memoryPersistence,
  type Exclusive,
  type Persistence,
} from "./persistence";
import { createRandom } from "./random";
import { memorySettings, takeFault, type SettingsStore } from "./settings";
import type {
  EngineState,
  EnrollmentRow,
  IdentityState,
  Tables,
  UserRow,
} from "./tables";

/** The answer time of the mock in ms (plan §4.3.1). */
export const LATENCY = { min: 80, max: 400 };

interface EngineOptions {
  seedId?: string;
  persistence?: Persistence;
  settings?: SettingsStore;
  /** Off in unit tests and on the server. */
  latency?: boolean;
  /** Every write is refused: the engine behind server components (§4.3.4). */
  readOnly?: boolean;
  now?: () => number;
}

/** An email that WorkSim would send. The mock sends none. */
export interface SentMail {
  kind: "email_verification" | "password_reset" | "account_locked";
  to: string;
  /** A path of this app, with the token. */
  link?: string;
  sentAt: string;
}

/** What a public operation works on: there may be nobody signed in. */
export interface PublicContext {
  tables: Tables;
  identity: IdentityState;
  user?: UserRow;
  now: number;
  signIn(id: UserId): void;
  /** Ends the session of the caller. */
  signOut(): void;
  /** Goes out once the change is saved, like a job of the outbox (ADR-023). */
  send(mail: Omit<SentMail, "sentAt">): void;
}

/** What an operation works on: the data, who asks, and the time. */
export interface Context extends PublicContext {
  user: UserRow;
  clockOf(enrollment: EnrollmentRow): ClockService;
}

/**
 * Returned by the work of a write: keep the changes, then reject. An error that is thrown
 * takes the changes with it, and a failed login has to count (FR-05).
 */
export class SaveThenReject {
  constructor(readonly error: ApiError) {}
}

/**
 * The asynchronous part of a write, such as hashing a password. It runs before the work and
 * only reads; another write may come in between, so the work checks what it relies on.
 */
type Prepare<P> = (state: Readonly<EngineState>) => Promise<P>;
type Work<C, P, T> = (context: C, prepared: P) => T | SaveThenReject;

type EngineContext = PublicContext & Pick<Context, "clockOf">;

/** The guard of every operation that is not public (FR-09, FR-100). */
const signedIn =
  <P, T>(work: Work<Context, P, T>): Work<EngineContext, P, T> =>
  ({ user, ...context }, prepared) => {
    if (!user) throw new ApiError("SessionExpired");
    if (user.status === "suspended") throw new ApiError("AccountSuspended");
    return work({ ...context, user }, prepared);
  };

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * The in-process backend. It runs every operation the same way: wait, fail when a fault is
 * set, then load the latest state, work on a copy and save the copy only when it succeeds.
 * The saved state is the truth, like a database: other tabs change it too (FU-046).
 */
export class SimEngine {
  /** The state as this tab last loaded or saved it. Use it only through `latest`. */
  private current?: EngineState;
  /** Kept, because a seed can depend on the time at which it is made. */
  private seed?: EngineState;
  /**
   * The storage failed once. From then on `current` is the truth of this tab: loading again
   * could go back to an older state, and saving would undo the work of the other tabs.
   */
  private detached = false;
  private readonly persistence: Persistence;
  /** Every use of the state is one step in here. A step must not start another one. */
  private readonly exclusive: Exclusive;
  private readonly settings: SettingsStore;
  /** The dev hook listens here. Without it, nobody ever sees an email or its token. */
  onMail?: (mail: SentMail) => void;
  private readonly jitter: () => number;

  constructor(private readonly options: EngineOptions = {}) {
    this.persistence = options.persistence ?? memoryPersistence();
    this.exclusive = this.persistence.exclusive ?? createQueue();
    this.settings = options.settings ?? memorySettings();
    this.jitter = createRandom(`latency:${options.seedId ?? DEFAULT_SEED}`);
  }

  now(): number {
    return (this.options.now ?? Date.now)() + this.settings.read().clockOffset;
  }

  read<T>(operation: OperationName, work: (context: Context) => T): Promise<T> {
    return this.run(operation, signedIn(work), undefined, false);
  }

  write<T, P = undefined>(
    operation: OperationName,
    work: Work<Context, P, T>,
    prepare?: Prepare<P>,
  ): Promise<T> {
    return this.run(operation, signedIn(work), prepare, true);
  }

  /** For the public routes of CD-28 R-2. Everything else needs a session. */
  readPublic<T>(
    operation: OperationName,
    work: (context: PublicContext) => T,
  ): Promise<T> {
    return this.run(operation, work, undefined, false);
  }

  writePublic<T, P = undefined>(
    operation: OperationName,
    work: Work<PublicContext, P, T>,
    prepare?: Prepare<P>,
  ): Promise<T> {
    return this.run(operation, work, prepare, true);
  }

  /** Starts again from a seed: forgets every change, and the injected faults and latency. */
  async reset(seedId: string): Promise<void> {
    const { clockOffset } = this.settings.read();
    this.settings.write({ clockOffset, faults: {} });
    await this.exclusive(() => this.keep(createState(seedId)));
  }

  /** Only inside a step of `exclusive`, like `keep`. */
  private async latest(): Promise<EngineState> {
    const isShared = this.persistence.exclusive !== undefined;
    if (!this.detached && (isShared || !this.current)) {
      try {
        this.current = (await this.persistence.load()) ?? this.initial();
      } catch {
        this.detached = true;
      }
    }
    return (this.current ??= this.initial());
  }

  private initial(): EngineState {
    return (this.seed ??= createState(this.options.seedId ?? DEFAULT_SEED));
  }

  private async keep(state: EngineState): Promise<void> {
    this.current = state;
    if (this.detached) return;
    try {
      await this.persistence.save(state);
    } catch {
      // Blocked or full.
      this.detached = true;
    }
  }

  private async run<T, P>(
    operation: OperationName,
    work: Work<EngineContext, P, T>,
    prepare: Prepare<P> | undefined,
    isWrite: boolean,
  ): Promise<T> {
    if (this.options.latency) await wait(this.answerTime());
    const fault = takeFault(this.settings, operation);
    if (fault) throw this.failure(fault);
    if (isWrite && this.options.readOnly) throw new ApiError("Forbidden");

    // Only a write with something to prepare has a type for it.
    const prepared = (prepare &&
      (await prepare(await this.exclusive(() => this.latest())))) as P;

    const mails: SentMail[] = [];
    const result = await this.exclusive(async () => {
      const state = await this.latest();
      // From here to the end of the work nothing is asynchronous.
      const draft = isWrite ? structuredClone(state) : state;
      const outcome = work(this.context(draft, mails), prepared);
      const answer =
        outcome instanceof SaveThenReject ? outcome : structuredClone(outcome);
      if (isWrite) await this.keep(draft);
      return answer;
    });
    for (const mail of mails) this.onMail?.(mail);
    if (result instanceof SaveThenReject) throw result.error;
    return result;
  }

  /** Puts a user of a role into the session, or no one. For the dev hook only. */
  signInAs(role: UserRole | null): Promise<void> {
    return this.exclusive(async () => {
      const state = structuredClone(await this.latest());
      const user = Object.values(state.tables.users).find(
        (row) => row.role === role,
      );
      if (role && !user) throw new Error(`The seed has no ${role}`);
      state.sessionUserId = user?.id ?? null;
      await this.keep(state);
    });
  }

  private context(state: EngineState, mails: SentMail[]): EngineContext {
    const { tables, identity, sessionUserId } = state;
    const now = this.now();
    return {
      tables,
      identity,
      user: sessionUserId ? tables.users[sessionUserId] : undefined,
      now,
      clockOf: ({ learnerId, pauses }) =>
        new ClockService({
          versions: tables.users[learnerId]!.shiftVersions,
          pauses,
        }),
      signIn: (id) => {
        state.sessionUserId = id;
      },
      signOut: () => {
        state.sessionUserId = null;
      },
      send: (mail) =>
        void mails.push({ ...mail, sentAt: new Date(now).toISOString() }),
    };
  }

  private answerTime(): number {
    const jittered = LATENCY.min + this.jitter() * (LATENCY.max - LATENCY.min);
    return this.settings.read().latency ?? Math.round(jittered);
  }

  private failure(code: ApiErrorCode): ApiError {
    if (code === "RateLimited") return new ApiError(code, { retryAfter: 30 });
    const error = new ApiError(code);
    // Only a 500 has a correlation id (CD-28 §5).
    return error.status === 500
      ? new ApiError(code, { reference: `mock-${this.now().toString(36)}` })
      : error;
  }
}
