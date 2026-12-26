import { expect, test } from 'vitest';
import { finish, newDraft } from '../answers';
import { toEntries } from '../entries';
import { localDraft } from '../storage';
import { fixture } from './fixtures';

test('6. failed reads, invalid saves and concurrent tabs preserve the last stored bytes', () => {
  let raw: string | null = null;
  let throws = false;
  const tab = () => localDraft(() => ({
    getItem() { if (throws) throw Error(); return raw; },
    setItem(_, value) { raw = value; },
    removeItem() { raw = null; },
  }));
  const a = tab(), b = tab();
  const draft = newDraft();
  expect(a.save(draft)).toBe(false);
  for (const bad of ['bad JSON', JSON.stringify({ ...draft, version: 2 })]) {
    raw = bad;
    expect(a.load().status).toBe('incompatible');
    expect(a.save(draft)).toBe(false);
    expect(raw).toBe(bad);
  }
  expect(a.clear()).toBe(true);
  expect(a.save(draft)).toBe(true);
  const saved = raw;
  throws = true;
  expect(a.load().status).toBe('unavailable');
  throws = false;
  expect(a.save({ ...draft, values: { birthYear: '1988' } })).toBe(false);
  expect(raw).toBe(saved);
  expect(a.load().status).toBe('loaded');
  expect(a.save({ ...draft, values: { unknown: 'no' } })).toBe(false);
  expect(raw).toBe(saved);
  expect(b.load().status).toBe('loaded');
  expect(b.save({ ...draft, values: { birthYear: '1985' } })).toBe(true);
  const newer = raw;
  expect(a.save(draft)).toBe(false);
  expect(a.clear(false)).toBe(false);
  expect(raw).toBe(newer);
  expect(a.load().status).toBe('loaded');
  expect(a.save(draft)).toBe(true);
  expect(raw).toBe(saved);
});

test('7. selected T4 slips require at least one row even after finishing the page', () => {
  const { draft } = fixture('04-middle');
  for (const key of Object.keys(draft.values)) if (key.startsWith('t4Slips.')) delete draft.values[key];
  draft.counts.t4Slips = 0;
  const form = [{ path: 't4Slips' }];
  finish(draft, 't4Slips', form);
  expect(toEntries(draft, form)).toMatchObject({ kind: 'invalid', problems: [{ field: 't4Slips' }] });
});

test('7. a pension still needs the spouse-death answer when its control was omitted', () => {
  const { draft, form } = fixture('pensions/01-employer-pension-at-62');
  draft.selected = ['t4aSlips'];
  delete draft.values.pensionFromSpouseDeath;
  const missing = form.filter(c => c.path !== 'pensionFromSpouseDeath');
  finish(draft, 'pick', missing);
  finish(draft, 't4aSlips', missing);
  expect(toEntries(draft, missing)).toMatchObject({ kind: 'invalid', problems: [{ field: 'pensionFromSpouseDeath' }] });
});
