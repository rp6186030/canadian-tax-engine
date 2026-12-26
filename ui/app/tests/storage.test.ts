import { expect, test } from 'vitest';
import { newDraft, storageKey } from '../answers';
import { localDraft } from '../storage';

test('a second writer arrives between the read and write and cannot claim success', async () => {
  let raw: string | null = null;
  let queue = Promise.resolve();
  const lock = (key: string, change: () => boolean) => {
    expect(key).toBe(storageKey);
    const result = queue.then(change);
    queue = result.then(() => {});
    return result;
  };
  let interleave: (() => void) | undefined;
  const tab = () => localDraft(() => ({
    getItem() {
      const read = raw;
      const interrupt = interleave;
      interleave = undefined;
      interrupt?.();
      return read;
    },
    setItem(_, value) { raw = value; },
    removeItem() { raw = null; },
  }), lock);
  const a = tab(), b = tab();
  a.load();
  b.load();
  const first = newDraft(), second = newDraft();
  first.values.birthYear = '1985';
  second.values.birthYear = '1990';
  let competing: Promise<boolean> | undefined;
  interleave = () => { competing = b.save(second); };
  expect(await a.save(first)).toBe(true);
  expect(await competing).toBe(false);
  expect(raw).toBe(JSON.stringify(first));
  expect(second.values.birthYear).toBe('1990');
});

test('without locks, a silently lost write or removal fails verification', async () => {
  let raw: string | null = null;
  const tab = localDraft(() => ({
    getItem: () => raw,
    setItem() { raw = 'another tab'; },
    removeItem() {},
  }));
  tab.load();
  expect(await tab.save(newDraft())).toBe(false);
  expect(raw).toBe('another tab');
  expect(await tab.clear()).toBe(false);
});
