import { storageKey, validDraft } from './answers';

type Store = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

// Getting window.localStorage itself may throw for a local file. A failed
// load must not turn into a fresh draft that overwrites the existing copy.
export function localDraft(getStore: () => Store) {
  return localCopy(getStore, validDraft);
}

export function localCopy<T>(getStore: () => Store, valid: (data: unknown) => data is T) {
  // undefined means no verified read. null means a verified empty store.
  let previous: string | null | undefined;
  function load() {
    previous = undefined;
    try {
      const raw = getStore().getItem(storageKey);
      if (raw === null) {
        previous = null;
        return { status: 'empty' } as const;
      }
      let draft: unknown;
      try { draft = JSON.parse(raw); } catch { return { status: 'incompatible' } as const; }
      if (!valid(draft)) return { status: 'incompatible' } as const;
      previous = raw;
      return { status: 'loaded', draft } as const;
    } catch { return { status: 'unavailable' } as const; }
  }
  function save(draft: T) {
    try {
      if (!valid(draft) || previous === undefined) return false;
      const store = getStore();
      const raw = JSON.stringify(draft);
      if (store.getItem(storageKey) !== previous) {
        previous = undefined;
        return false;
      }
      store.setItem(storageKey, raw);
      previous = raw;
      return true;
    } catch { return false; }
  }
  function clear(explicit = true) {
    try {
      const store = getStore();
      if (!explicit && (previous === undefined || store.getItem(storageKey) !== previous)) return false;
      store.removeItem(storageKey);
      previous = null;
      return true;
    } catch { return false; }
  }
  return { load, save, clear };
}
