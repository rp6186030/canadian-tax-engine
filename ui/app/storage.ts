import { storageKey, validDraft } from './answers';

type Store = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export type Removal = 'clear' | 'stopSaving';
type Lock = (name: string, change: () => boolean) => Promise<boolean>;

// Getting window.localStorage itself may throw for a local file. A failed
// load must not turn into a fresh draft that overwrites the existing copy.
export function localDraft(getStore: () => Store, lock?: Lock) {
  return localCopy(getStore, validDraft, lock);
}

export function localCopy<T>(getStore: () => Store, valid: (data: unknown) => data is T, lock?: Lock, upgrade?: (raw: unknown) => T | undefined, tab?: () => Store, onRemoval?: (reason:Removal) => void) {
  // While another tab holds the Web Lock, keep the newest edit in this
  // tab only. Replay it solely against the exact copy that it edited.
  const pending = storageKey + '.pending';
  // An empty store before the first save is different from one emptied
  // by Clear everything. A draft from before revisions has revision zero.
  const revisionKey = storageKey + '.revision';
  const readRevision = (store:Store) => store.getItem(revisionKey) ?? '0';
  // Keep the last clear number across any number of stops. A tab
  // missing both events must still honour the earlier clear.
  const clearNumber = (value:string) => value.split(':')[0]!;
  let revision = '0';
  let latest: string | null = null;
  let protectedWrite = true;
  function backup(base: string | null) {
    try {
      if (latest === null) tab?.().removeItem(pending);
      else tab?.().setItem(pending, JSON.stringify([base,latest,revision]));
      protectedWrite = true;
    } catch { protectedWrite = false; }
  }
  // undefined means no verified read. null means a verified empty store.
  let previous: string | null | undefined;
  // Another tab cleared the return. A same-revision save is an
  // ordinary conflict and must leave this tab's work intact.
  function checkRemoval() {
    let current: string;
    try { current = readRevision(getStore()); } catch { return; }
    if (current === revision) return;
    const reason = clearNumber(current) === clearNumber(revision) ? 'stopSaving' : 'clear';
    revision = current;
    previous = latest = null;
    backup(null);
    onRemoval?.(reason);
    return reason;
  }
  function load() {
    previous = undefined;
    try {
      const store = getStore();
      revision = readRevision(store);
      const raw = store.getItem(storageKey);
      let current = raw;
      try {
        const copy = tab?.().getItem(pending);
        if (copy) {
          const [base,edit,savedRevision = '0'] = JSON.parse(copy);
          if (savedRevision === revision && base === raw && typeof edit === 'string') current = edit;
          else tab?.().removeItem(pending);
        }
      } catch { /* Ordinary storage can work without tab storage. */ }
      if (current === null) {
        previous = null;
        return { status: 'empty' } as const;
      }
      let draft: unknown;
      try { draft = JSON.parse(current); } catch { return { status: 'incompatible' } as const; }
      if (!valid(draft) && upgrade) draft = upgrade(draft);
      if (!valid(draft)) return { status: 'incompatible' } as const;
      previous = raw;
      return { status: 'loaded', draft } as const;
    } catch { return { status: 'unavailable' } as const; }
  }
  // A Web Lock serializes writers across tabs. Without one, a read after
  // writing can detect a conflict, but cannot make localStorage atomic.
  async function replace(next: string | null, reason?: Removal) {
    const explicit = reason === 'clear';
    const queuedRevision = revision;
    function change() {
      const store = getStore();
      const current = readRevision(store);
      if (!explicit && queuedRevision !== current) {
        checkRemoval();
        return false;
      }
      if (!explicit && (previous === undefined || store.getItem(storageKey) !== previous)) {
        previous = undefined;
        return false;
      }
      if (next === null) {
        const advanced = explicit ? String(BigInt(clearNumber(current)) + 1n)
          : clearNumber(current) + ':' + String(BigInt(current.split(':')[1] ?? '0') + 1n);
        store.setItem(revisionKey,advanced);
        if (readRevision(store) !== advanced) return false;
        revision = advanced;
        store.removeItem(storageKey);
      } else store.setItem(storageKey, next);
      if (store.getItem(storageKey) !== next) {
        previous = undefined;
        return false;
      }
      previous = next;
      // An older write can finish while a newer one is queued. Advance
      // the recovery copy's base without discarding the newer edit.
      if (latest === next) latest = null;
      backup(next);
      return true;
    }
    try { return lock ? await lock(storageKey, change) : change(); }
    catch { return false; }
  }

  async function save(draft: T) {
    try {
      if (!valid(draft) || previous === undefined) return false;
      // Capture this edit before waiting for the lock.
      latest = JSON.stringify(draft);
      backup(previous);
      return replace(latest);
    } catch { return false; }
  }
  function remove(reason: Removal) {
    latest = null;
    backup(null);
    return replace(null, reason);
  }
  return { load, save, remove, checkRemoval, protectedWrite: () => protectedWrite };
}
