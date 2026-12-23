import { ApiError, type ApiErrorCode, type UserRole } from "../../../contracts";
import type { OperationName } from "../../../ports";
import { createState } from "../fixtures/scenarios";
import { DEFAULT_SEED } from "../fixtures/seed";

import { ClockService } from "./clock";
import { memoryPersistence, type Persistence } from "./persistence";
import { createRandom } from "./random";
import { memorySettings, takeFault, type SettingsStore } from "./settings";
import type { EngineState, EnrollmentRow, Tables, UserRow } from "./tables";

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

/** What an operation works on: the data, who asks, and the time. */
export interface Context {
  tables: Tables;
  user: UserRow;
  now: number;
  clockOf(enrollment: EnrollmentRow): ClockService;
  /** Ends the session of the caller. */
  signOut(): void;
}

type Work<T> = (context: Context) => T;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * The in-process backend. It owns the data and runs every operation the same way: wait,
 * fail when a fault is set, then work on a copy and keep the copy only when it succeeds.
 */
export class SimEngine {
  /** Read it directly and never through an awaited promise, which could be out of date. */
  private current?: EngineState;
  private loading?: Promise<void>;
  private readonly persistence: Persistence;
  private readonly settings: SettingsStore;
  private readonly jitter: () => number;

  constructor(private readonly options: EngineOptions = {}) {
    this.persistence = options.persistence ?? memoryPersistence();
    this.settings = options.settings ?? memorySettings();
    this.jitter = createRandom(`latency:${options.seedId ?? DEFAULT_SEED}`);
  }

  now(): number {
    return (this.options.now ?? Date.now)() + this.settings.read().clockOffset;
  }

  read<T>(operation: OperationName, work: Work<T>): Promise<T> {
    return this.run(operation, work, false);
  }

  write<T>(operation: OperationName, work: Work<T>): Promise<T> {
    return this.run(operation, work, true);
  }

  /** Starts again from a seed: forgets every change, and the injected faults and latency. */
  async reset(seedId: string): Promise<void> {
    await this.load();
    const { clockOffset } = this.settings.read();
    this.settings.write({ clockOffset, faults: {} });
    this.current = createState(seedId);
    await this.persistence.save(this.current);
  }

  private load(): Promise<void> {
    return (this.loading ??= this.persistence.load().then((saved) => {
      this.current = saved ?? createState(this.options.seedId ?? DEFAULT_SEED);
    }));
  }

  private async run<T>(
    operation: OperationName,
    work: Work<T>,
    isWrite: boolean,
  ): Promise<T> {
    await this.load();
    if (this.options.latency) await wait(this.answerTime());
    const fault = takeFault(this.settings, operation);
    if (fault) throw this.failure(fault);
    if (isWrite && this.options.readOnly) throw new ApiError("Forbidden");

    // From here to the assignment nothing is asynchronous, so writes cannot overlap.
    const state = this.current!;
    const draft = isWrite ? structuredClone(state) : state;
    const result = structuredClone(work(this.context(draft)));
    if (isWrite) {
      this.current = draft;
      await this.persistence.save(draft);
    }
    return result;
  }

  /** Puts a user of a role into the session, or no one. For the dev hook only. */
  async signInAs(role: UserRole | null): Promise<void> {
    await this.load();
    const state = structuredClone(this.current!);
    const user = Object.values(state.tables.users).find(
      (row) => row.role === role,
    );
    if (role && !user) throw new Error(`The seed has no ${role}`);
    state.sessionUserId = user?.id ?? null;
    this.current = state;
    await this.persistence.save(state);
  }

  private context(state: EngineState): Context {
    const { tables, sessionUserId } = state;
    const user = sessionUserId ? tables.users[sessionUserId] : undefined;
    if (!user) throw new ApiError("SessionExpired");
    return {
      tables,
      user,
      now: this.now(),
      clockOf: ({ learnerId, pauses }) =>
        new ClockService({
          versions: tables.users[learnerId]!.shiftVersions,
          pauses,
        }),
      signOut: () => {
        state.sessionUserId = null;
      },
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
