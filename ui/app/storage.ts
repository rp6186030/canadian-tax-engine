import { storageKey, validDraft } from './answers';

type Store = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

type Lock = (name: string, change: () => boolean) => Promise<boolean>;

// Getting window.localStorage itself may throw for a local file. A failed
// load must not turn into a fresh draft that overwrites the existing copy.
export function localDraft(getStore: () => Store, lock?: Lock) {
  return localCopy(getStore, validDraft, lock);
}

export function localCopy<T>(getStore: () => Store, valid: (data: unknown) => data is T, lock?: Lock, upgrade?: (raw: unknown) => T | undefined) {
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
      if (!valid(draft) && upgrade) draft = upgrade(draft);
      if (!valid(draft)) return { status: 'incompatible' } as const;
      previous = raw;
      return { status: 'loaded', draft } as const;
    } catch { return { status: 'unavailable' } as const; }
  }
  // A Web Lock serializes writers across tabs. Without one, a read after
  // writing can detect a conflict, but cannot make localStorage atomic.
  async function replace(next: string | null, explicit = false) {
    function change() {
      const store = getStore();
      if (!explicit && (previous === undefined || store.getItem(storageKey) !== previous)) {
        previous = undefined;
        return false;
      }
      if (next === null) store.removeItem(storageKey);
      else store.setItem(storageKey, next);
      if (store.getItem(storageKey) !== next) {
        previous = undefined;
        return false;
      }
      previous = next;
      return true;
    }
    try { return lock ? await lock(storageKey, change) : change(); }
    catch { return false; }
  }

  async function save(draft: T) {
    try {
      if (!valid(draft) || previous === undefined) return false;
      // Capture this edit before waiting for the lock.
      return replace(JSON.stringify(draft));
    } catch { return false; }
  }
  return { load, save, clear: (explicit = true) => replace(null, explicit) };
}
