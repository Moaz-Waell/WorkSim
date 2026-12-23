import {
  CLIENT_ERROR_STATUS,
  ERROR_STATUS,
  type ApiErrorCode,
} from "../../contracts";
import type { OperationName } from "../../ports";

import type { MockSettings, SettingsStore } from "./engine/settings";
import type { SentMail, SimEngine } from "./engine/sim-engine";

/** `window.__WORKSIM_MOCK__`, in dev-tools builds only (FE-R7). */
export interface MockHook {
  /** Puts the data back to a seed. Reload the page to show it. */
  reset(seedId: string): Promise<void>;
  /** Signs in as the seeded user of a role. Reload the page to show it, as with `reset`. */
  signInAs(role: "learner" | "admin" | "proctor"): Promise<void>;
  signOut(): Promise<void>;
  /** The next call of an operation fails, also after a reload. `times` makes it more. */
  injectFault(
    operation: OperationName,
    code: ApiErrorCode,
    times?: number,
  ): void;
  clearFaults(): void;
  /**
   * The emails "sent" since the page loaded, oldest first. They live in the memory of the
   * tab and nowhere else: read a link before you leave the page.
   */
  outbox(): SentMail[];
  /** A fixed answer time in ms; `null` goes back to 80 to 400. */
  setLatency(ms: number | null): void;
  clock: {
    now(): string;
    /** Moves the engine's clock forward, also after a reload. */
    advance(ms: number): void;
    reset(): void;
  };
}

declare global {
  interface Window {
    __WORKSIM_MOCK__?: MockHook;
  }
}

export function installDevHook(
  engine: SimEngine,
  settings: SettingsStore,
): void {
  const change = (next: Partial<MockSettings>) =>
    settings.write({ ...settings.read(), ...next });

  const mails: SentMail[] = [];
  engine.onMail = (mail) => mails.push(mail);

  window.__WORKSIM_MOCK__ = {
    reset: (seedId) => engine.reset(seedId),
    signInAs: (role) =>
      engine.signInAs(role === "admin" ? "administrator" : role),
    signOut: () => engine.signInAs(null),
    injectFault(operation, code, times = 1) {
      if (!(code in ERROR_STATUS || code in CLIENT_ERROR_STATUS)) {
        throw new Error(`Unknown error code: ${code}`);
      }
      const { faults } = settings.read();
      change({ faults: { ...faults, [operation]: { code, times } } });
    },
    clearFaults: () => change({ faults: {} }),
    outbox: () => structuredClone(mails),
    setLatency: (ms) => change({ latency: ms ?? undefined }),
    clock: {
      now: () => new Date(engine.now()).toISOString(),
      advance: (ms) =>
        change({ clockOffset: settings.read().clockOffset + ms }),
      reset: () => change({ clockOffset: 0 }),
    },
  };
}
