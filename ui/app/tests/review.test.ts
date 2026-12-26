import { expect, test } from 'vitest';
import { estimate } from '../estimate';
import { finish, newDraft, pages } from '../answers';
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

test('1. omitting box 46 cannot silently remove a gift, whether the box is filled or unanswered', () => {
  const { draft, form } = fixture('04-middle');
  const path = 't4Slips.0.box46';
  draft.values[path] = '$1,000';
  expect(estimate(draft, form)).toMatchObject({ status: 'estimate', outcome: { amount: 660609 } });
  const missing = form.filter(c => c.path !== path);
  finish(draft, 't4Slips', missing);
  expect(draft.finished.t4Slips).toBeUndefined();
  expect(estimate(draft, missing)).toMatchObject({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ box: path })]) });
  delete draft.values[path];
  finish(draft, 't4Slips');
  expect(estimate(draft)).toMatchObject({ status: 'invalid', problems: [{ box: path }] });
  draft.values[path] = '9'.repeat(100001);
  expect(estimate(draft)).toMatchObject({ status: 'invalid', problems: [{ box: path }] });
});

test('1. a selected topic without an app definition blocks before calculation', () => {
  const { draft } = fixture('14-rrsp-partial');
  for (const page of pages(draft)) finish(draft, page);
  expect(estimate(draft)).toMatchObject({ status: 'invalid', problems: [
    { box: 'rrsp', message: expect.stringContaining('Not in the app yet') },
  ] });
});

test('2. orphaned T3 and foreign confirmations cannot restore a removed T3 or its ticks', () => {
  const { draft, form } = fixture('t3-slips/01-ordinary-fund');
  draft.selected = draft.selected.filter(id => id !== 't3Slips');
  delete draft.values.t3Conditions;
  draft.ticks.t3Conditions = { 'A reviewed statement': true };
  for (const page of pages(draft)) finish(draft, page, form);
  const result = estimate(draft, form);
  expect(result).toMatchObject({ status: 'estimate', outcome: { kind: 'refund', amount: 149523 } });
  expect('leftOut' in result && result.leftOut).toEqual(expect.arrayContaining(['t3Conditions', 't3Slips.0.box21', 'foreignTaxConditions']));
});

test('2. page assignment cannot enable a deselected RRSP', () => {
  const { draft, form } = fixture('14-rrsp-partial');
  draft.selected = ['t4Slips'];
  for (const c of form) if (c.path.startsWith('rrsp.')) c.page = 'about';
  for (const page of pages(draft)) finish(draft, page, form);
  const ready = toEntries(draft, form);
  expect(ready.kind === 'ready' && ready.entries.rrsp).toBeNull();
  expect(ready.leftOut).toContain('rrsp.amountToDeduct');
});

test('2. saved off decision suppresses a home office even without the switch descriptor', () => {
  const { draft, form } = fixture('self-employment/05-home-office-limited');
  draft.values['selfEmployment.sales'] = '50000';
  draft.parts['selfEmployment.homeOffice'] = false;
  finish(draft, 'selfEmployment', form);
  expect(estimate(draft, form)).toMatchObject({ status: 'estimate', outcome: { amount: 1213584 },
    leftOut: expect.arrayContaining(['selfEmployment.homeOffice.heat']) });
});
