/** Where a preference is kept. The theme is also copied to the account, see AccountThemeSync. */
export interface PreferencePersistence<T> {
  load(): T;
  save(value: T): void;
  /** Reports changes made elsewhere, such as in another tab. Returns a cleanup. */
  watch?(onChange: () => void): () => void;
}

export interface PreferenceStore<T> {
  get(): T;
  set(value: T): void;
  subscribe(listener: () => void): () => void;
}

export function createPreferenceStore<T>(
  persistence: PreferencePersistence<T>,
): PreferenceStore<T> {
  const listeners = new Set<() => void>();
  let current: { value: T } | undefined;
  let stopWatching: (() => void) | undefined;

  const get = () => (current ??= { value: persistence.load() }).value;

  const update = (value: T) => {
    current = { value };
    listeners.forEach((listener) => listener());
  };

  return {
    get,
    set(value) {
      if (value === get()) return;
      persistence.save(value);
      update(value);
    },
    subscribe(listener) {
      if (listeners.size === 0) {
        stopWatching = persistence.watch?.(() => {
          const value = persistence.load();
          if (value !== get()) update(value);
        });
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stopWatching?.();
      };
    },
  };
}

/**
 * Keeps one of a fixed set of values in localStorage. The first value is the default,
 * used when nothing valid is stored. When storage is blocked, the choice lasts for the visit.
 */
export function localStoragePersistence<T extends string>(
  key: string,
  values: readonly [T, ...T[]],
): PreferencePersistence<T> {
  return {
    load() {
      try {
        const stored = localStorage.getItem(key);
        return values.find((value) => value === stored) ?? values[0];
      } catch {
        return values[0];
      }
    },
    save(value) {
      try {
        localStorage.setItem(key, value);
      } catch {
        // Storage is blocked or full.
      }
    },
    watch(onChange) {
      const onStorage = (event: StorageEvent) => {
        // The key is null when another tab clears all storage.
        if (event.key === key || event.key === null) onChange();
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    },
  };
}
