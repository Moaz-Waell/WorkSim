import type { EngineState } from "./tables";

/** Raise this when the shape of the tables changes: the old data is then dropped. */
export const STORAGE_VERSION = 6;
const PREFIX = "worksim-mock-v";
export const STORAGE_KEY = `${PREFIX}${STORAGE_VERSION}`;

/** Runs one step after the other: each starts when the one before it has ended. */
export type Exclusive = <T>(step: () => Promise<T>) => Promise<T>;

export interface Persistence {
  /** `undefined` when nothing was ever saved. Rejects when the storage cannot be read. */
  load(): Promise<EngineState | undefined>;
  /** Rejects when the state was not saved. */
  save(state: EngineState): Promise<void>;
  /**
   * Only for a storage that other tabs change too: no tab interrupts the step, and the
   * engine loads the state again in each one. Without it the engine loads once.
   */
  exclusive?: Exclusive;
}

/** The part of idb-keyval that is used here. */
export interface KeyValueStore {
  get(key: string): Promise<EngineState | undefined>;
  set(key: string, value: EngineState): Promise<void>;
  keys(): Promise<IDBValidKey[]>;
  delMany(keys: IDBValidKey[]): Promise<void>;
}

export function createQueue(): Exclusive {
  let last: Promise<unknown> = Promise.resolve();
  return (step) => {
    const run = last.then(step);
    last = run.catch(() => undefined);
    return run;
  };
}

/** One for the tab, because all its engines use the same storage. */
const inThisTab = createQueue();

/**
 * One step at a time in all tabs. `navigator.locks` needs a secure context, and it refuses
 * when the storage is blocked: the steps of this tab then still wait for each other.
 */
const inAllTabs: Exclusive = (step) =>
  inThisTab(async () => {
    const locks = navigator.locks as LockManager | undefined;
    if (!locks) return step();
    let started = false;
    try {
      return await locks.request(STORAGE_KEY, () => {
        started = true;
        return step();
      });
    } catch (error) {
      // An error of the step itself: it must not run twice.
      if (started) throw error;
      return step();
    }
  });

/** The storage that all tabs share, like the database of a server. */
export function createPersistence(store: KeyValueStore): Persistence {
  let cleaned = false;
  const dropOutdated = async () => {
    if (cleaned) return;
    cleaned = true;
    const outdated = (await store.keys()).filter(
      (key) => String(key).startsWith(PREFIX) && key !== STORAGE_KEY,
    );
    if (outdated.length > 0) await store.delMany(outdated);
  };
  return {
    async load() {
      // Old data only takes up space. The state itself may still be readable.
      await dropOutdated().catch(() => undefined);
      return store.get(STORAGE_KEY);
    },
    save: (state) => store.set(STORAGE_KEY, state),
    exclusive: inAllTabs,
  };
}

/** Starts with the given data, or with the seed. The engine that uses it keeps the changes. */
export const memoryPersistence = (initial?: EngineState): Persistence => ({
  load: () => Promise.resolve(initial),
  save: () => Promise.resolve(),
});
