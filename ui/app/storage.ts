import { restore, storageKey, validDraft, type Draft } from './answers';

type Store = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

// Getting window.localStorage itself may throw for a local file. A failed
// load must not turn into a fresh draft that overwrites the existing copy.
export function localDraft(getStore: () => Store) {
  function load() {
    try {
      const raw = getStore().getItem(storageKey);
      if (raw === null) return { status: 'empty' } as const;
      const draft = restore(raw);
      return draft ? { status: 'loaded', draft } as const : { status: 'incompatible' } as const;
    } catch { return { status: 'unavailable' } as const; }
  }
  function save(draft: Draft) {
    try {
      if (!validDraft(draft)) return false;
      getStore().setItem(storageKey, JSON.stringify(draft));
      return true;
    } catch { return false; }
  }
  function clear() {
    try { getStore().removeItem(storageKey); return true; } catch { return false; }
  }
  return { load, save, clear };
}
