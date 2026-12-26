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
  function load() {
    try {
      const raw = getStore().getItem(storageKey);
      if (raw === null) return { status: 'empty' } as const;
      let draft: unknown;
      try { draft = JSON.parse(raw); } catch { return { status: 'incompatible' } as const; }
      return valid(draft) ? { status: 'loaded', draft } as const : { status: 'incompatible' } as const;
    } catch { return { status: 'unavailable' } as const; }
  }
  function save(draft: T) {
    try {
      if (!valid(draft)) return false;
      getStore().setItem(storageKey, JSON.stringify(draft));
      return true;
    } catch { return false; }
  }
  function clear() {
    try { getStore().removeItem(storageKey); return true; } catch { return false; }
  }
  return { load, save, clear };
}
