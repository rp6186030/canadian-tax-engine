import { expect, test } from 'vitest';
import { newDraft, storageKey } from '../answers';
import { localCopy, localDraft } from '../storage';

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

test('a queued edit survives reload only against its original copy and is removed after save',async()=>{
  const memory = () => {
    let raw:string|null=null;
    return {getItem:()=>raw,setItem:(_:string,text:string)=>{raw=text;},removeItem:()=>{raw=null;}};
  };
  const disk=memory(), tab=memory();
  const delayed: (()=>void)[]=[];
  const open=()=>localCopy(()=>disk,(value):value is string=>typeof value==='string',
    (_,change)=>new Promise(resolve=>delayed.push(()=>resolve(change()))),undefined,()=>tab);
  disk.setItem(storageKey,'"514.20"');
  const a=open();
  a.load();
  const first=a.save('514.2'), second=a.save('514.21');
  delayed.shift()!();
  expect(await first).toBe(true);
  expect(open().load()).toEqual({status:'loaded',draft:'514.21'});
  delayed.shift()!();
  expect(await second).toBe(true);
  expect(tab.getItem()).toBeNull();
  const old=a.save('514.22');
  disk.setItem(storageKey,'"different tab"');
  expect(open().load()).toEqual({status:'loaded',draft:'different tab'});
  expect(tab.getItem()).toBeNull();
  delayed.shift()!();
  expect(await old).toBe(false);
});
