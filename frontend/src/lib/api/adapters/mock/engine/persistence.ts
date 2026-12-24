import type { EngineState } from "./tables";

/** Raise this when the shape of the tables changes: the old data is then dropped. */
export const STORAGE_VERSION = 5;
const PREFIX = "worksim-mock-v";
export const STORAGE_KEY = `${PREFIX}${STORAGE_VERSION}`;

export interface Persistence {
  load(): Promise<EngineState | undefined>;
  save(state: EngineState): Promise<void>;
}

/** The part of idb-keyval that is used here. */
export interface KeyValueStore {
  get(key: string): Promise<EngineState | undefined>;
  set(key: string, value: EngineState): Promise<void>;
  keys(): Promise<IDBValidKey[]>;
  delMany(keys: IDBValidKey[]): Promise<void>;
}

/** Without storage, for example in a private window, the data lasts as long as the page. */
export function createPersistence(store: KeyValueStore): Persistence {
  return {
    async load() {
      try {
        const outdated = (await store.keys()).filter(
          (key) => String(key).startsWith(PREFIX) && key !== STORAGE_KEY,
        );
        if (outdated.length > 0) await store.delMany(outdated);
        return await store.get(STORAGE_KEY);
      } catch {
        return undefined;
      }
    },
    async save(state) {
      try {
        await store.set(STORAGE_KEY, state);
      } catch {
        // Blocked or full. The engine keeps its copy in memory.
      }
    },
  };
}

/** Starts with the given data, or with the seed. Nothing is kept. */
export const memoryPersistence = (initial?: EngineState): Persistence => ({
  load: () => Promise.resolve(initial),
  save: () => Promise.resolve(),
});
