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
    getItem(key) {
      if (key !== storageKey) return null;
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
    getItem: key => key===storageKey ? raw : null,
    setItem() { raw = 'another tab'; },
    removeItem() {},
  }));
  tab.load();
  expect(await tab.save(newDraft())).toBe(false);
  expect(raw).toBe('another tab');
  expect(await tab.remove('clear')).toBe(false);
});

function memory() {
  const values=new Map<string,string>();
  return {values,getItem:(key:string)=>values.get(key) ?? null,
    setItem:(key:string,value:string)=>values.set(key,value),removeItem:(key:string)=>values.delete(key)};
}

test('a queued edit survives reload only against its original copy and is removed after save',async()=>{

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
  expect(tab.getItem(storageKey+'.pending')).toBeNull();
  const old=a.save('514.22');
  disk.setItem(storageKey,'"different tab"');
  expect(open().load()).toEqual({status:'loaded',draft:'different tab'});
  expect(tab.getItem(storageKey+'.pending')).toBeNull();
  delayed.shift()!();
  expect(await old).toBe(false);
});

test('clearing twice defeats a stale tab backup and queued save across reloads, even from an empty store', async()=>{
  const disk=memory(), tab=memory();
  const queued:(()=>void)[]=[];
  const valid=(value:unknown):value is string=>typeof value==='string';
  const open=()=>localCopy(()=>disk,valid,(_,write)=>new Promise(resolve=>queued.push(()=>resolve(write()))),undefined,()=>tab);
  const first=open(), second=localCopy(()=>disk,valid);
  expect(first.load().status).toBe('empty');
  expect(second.load().status).toBe('empty');
  const save=first.save('63121.88');
  expect(open().load()).toEqual({status:'loaded',draft:'63121.88'});
  expect(await second.save('another return')).toBe(true);
  expect(await second.remove('clear')).toBe(true);
  expect([...disk.values]).toEqual([[storageKey+'.revision','1']]);
  queued.shift()!();
  expect(await save).toBe(false);
  expect(tab.values.size).toBe(0);
  expect(open().load().status).toBe('empty');
  const between=open();
  between.load();
  const later=between.save('63121.89');
  expect(await second.remove('clear')).toBe(true);
  expect([...disk.values]).toEqual([[storageKey+'.revision','2']]);
  expect(open().load().status).toBe('empty');
  expect(await second.save('new return')).toBe(true);
  queued.shift()!();
  expect(await later).toBe(false);
  expect(open().load()).toEqual({status:'loaded',draft:'new return'});
});

test('a clear discards the pending copy even before a waiting save runs, but an ordinary conflict keeps it',async()=>{
  const disk=memory(), tab=memory();
  const queue:(()=>void)[]=[];
  let resets=0;
  const valid=(value:unknown):value is string=>typeof value==='string';
  const a=localCopy(()=>disk,valid,(_,write)=>new Promise(resolve=>queue.push(()=>resolve(write()))),
    undefined,()=>tab,()=>resets++);
  const b=localCopy(()=>disk,valid);
  a.load();
  b.load();
  const edit=a.save('63121.88');
  expect(await b.save('second')).toBe(true);
  a.checkRemoval();
  expect(tab.values.size).toBe(1);
  expect(resets).toBe(0);
  expect(await b.remove('clear')).toBe(true);
  a.checkRemoval();
  expect(tab.values.size).toBe(0);
  expect(resets).toBe(1);
  const fresh=a.save('new');
  queue.shift()!();
  expect(await edit).toBe(false);
  expect(tab.values.size).toBe(1);
  queue.shift()!();
  expect(await fresh).toBe(true);
  expect(disk.getItem(storageKey)).toBe('"new"');
});

test('stopping saves invalidates backups and queued edits but does not reset another live return',async()=>{
  const disk=memory(), tab=memory(), seen:string[]=[];
  let run!:()=>void;
  const valid=(value:unknown):value is string=>typeof value==='string';
  const other=()=>localCopy(()=>disk,valid,(_,write)=>new Promise(resolve=>{run=()=>resolve(write());}),
    undefined,()=>tab,reason=>seen.push(reason));
  const a=localCopy(()=>disk,valid), b=other(), asleep=other();
  a.load();
  b.load();
  asleep.load();
  const queued=b.save('63121.88');
  expect(await a.remove('stopSaving')).toBe(true);
  run();
  expect(await queued).toBe(false);
  expect(seen).toEqual(['stopSaving']);
  expect(tab.values.size).toBe(0);
  expect(disk.getItem(storageKey)).toBeNull();
  expect(await a.remove('clear')).toBe(true);
  expect(await a.remove('stopSaving')).toBe(true);
  asleep.checkRemoval();
  expect(seen).toEqual(['stopSaving','clear']);
});
