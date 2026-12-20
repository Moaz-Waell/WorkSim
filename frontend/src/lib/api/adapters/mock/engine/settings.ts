import type { ApiErrorCode } from "../../../contracts";
import type { OperationName } from "../../../ports";

interface Fault {
  code: ApiErrorCode;
  /** How many calls still fail. */
  times: number;
}

/** What a developer or a test changes about the mock. None of it is WorkSim data. */
export interface MockSettings {
  faults: Partial<Record<OperationName, Fault>>;
  /** A fixed answer time in ms, instead of the seeded 80 to 400. */
  latency?: number;
  /** Moves the engine's clock, in ms (D-UI-06). */
  clockOffset: number;
}

export interface SettingsStore {
  read(): MockSettings;
  write(settings: MockSettings): void;
}

const DEFAULTS: MockSettings = { faults: {}, clockOffset: 0 };

export function memorySettings(): SettingsStore {
  let current = DEFAULTS;
  return { read: () => current, write: (next) => void (current = next) };
}

/** Per tab, and kept over a reload, so that the first request of a page can fail too. */
export function sessionSettings(key = "worksim-mock-settings"): SettingsStore {
  return {
    read() {
      const stored = sessionStorage.getItem(key);
      return stored
        ? { ...DEFAULTS, ...(JSON.parse(stored) as Partial<MockSettings>) }
        : DEFAULTS;
    },
    write: (next) => sessionStorage.setItem(key, JSON.stringify(next)),
  };
}

/** Counts the fault down and returns its code, when the operation should fail now. */
export function takeFault(
  store: SettingsStore,
  operation: OperationName,
): ApiErrorCode | undefined {
  const settings = store.read();
  const { [operation]: fault, ...others } = settings.faults;
  if (!fault) return undefined;
  const faults =
    fault.times > 1
      ? { ...others, [operation]: { ...fault, times: fault.times - 1 } }
      : others;
  store.write({ ...settings, faults });
  return fault.code;
}
