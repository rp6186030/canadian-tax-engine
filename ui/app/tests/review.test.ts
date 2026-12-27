import { expect, test } from 'vitest';
import { estimate, session } from '../estimate';
import { newDraft, pages, storageKey, tick } from '../answers';
import { controls, finish, forQuestions, toEntries, unfinished } from '../entries';
import { localDraft } from '../storage';
import { fixture } from './fixtures';

test('6. failed reads, invalid saves and concurrent tabs preserve the last stored bytes', async () => {
  let raw: string | null = null;
  let revision: string | null = null;
  let throws = false;
  const tab = () => localDraft(() => ({
    getItem(key) { if (throws) throw Error(); return key===storageKey ? raw : revision; },
    setItem(key, value) { if (key===storageKey) raw = value; else revision = value; },
    removeItem() { raw = null; },
  }));
  const a = tab(), b = tab();
  const draft = newDraft();
  expect(await a.save(draft)).toBe(false);
  for (const bad of ['bad JSON', JSON.stringify({ ...draft, version: 2 })]) {
    raw = bad;
    expect(a.load().status).toBe('incompatible');
    expect(await a.save(draft)).toBe(false);
    expect(raw).toBe(bad);
  }
  expect(await a.remove('clear')).toBe(true);
  expect(await a.save(draft)).toBe(true);
  const saved = raw;
  throws = true;
  expect(a.load().status).toBe('unavailable');
  throws = false;
  expect(await a.save({ ...draft, values: { birthYear: '1988' } })).toBe(false);
  expect(raw).toBe(saved);
  expect(a.load().status).toBe('loaded');
  expect(await a.save({ ...draft, values: { unknown: 'no' } })).toBe(false);
  expect(raw).toBe(saved);
  expect(b.load().status).toBe('loaded');
  expect(await b.save({ ...draft, values: { birthYear: '1985' } })).toBe(true);
  const newer = raw;
  expect(await a.save(draft)).toBe(false);
  expect(await a.remove('stopSaving')).toBe(false);
  expect(raw).toBe(newer);
  expect(a.load().status).toBe('loaded');
  expect(await a.save(draft)).toBe(true);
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
  const { draft } = fixture('04-middle');
  draft.selected.push('movingExpenses');
  for (const page of pages(draft)) finish(draft, page);
  expect(estimate(draft)).toMatchObject({ status: 'invalid', problems: [
    { box: 'movingExpenses', message: expect.stringContaining('Not in the app yet') },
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

test('3. changing rental income adds two new statements and a raw Yes is never evidence', () => {
  const { draft, form } = fixture('rental/05-rent-only');
  const path = 'rentalIncome.meetsConditions';
  const reviewed = Object.keys(draft.ticks[path]!);
  const app = session(draft, form);
  expect(app.run().status).toBe('estimate');
  app.edit('rentalIncome', d => { d.values['rentalIncome.otherIncome'] = '250'; });
  const statements = controls(draft, form).find(c => c.path === path)!.statements!;
  expect(statements.length).toBe(reviewed.length + 2);
  expect(Object.keys(draft.ticks[path]!)).toEqual(reviewed);
  finish(draft, 'rentalIncome', form);
  expect(app.run().status).toBe('invalid');
  for (const sentence of statements) tick(draft, path, sentence, true);
  finish(draft, 'rentalIncome', form);
  expect(app.run().status).toBe('estimate');
  app.edit('rentalIncome', d => { d.values[path] = 'true'; });
  finish(draft, 'rentalIncome', form);
  expect(app.run().status).toBe('invalid');
});

test('3. switching eligible children cannot carry the first child’s review to the second', () => {
  const { draft, form } = fixture('children/01-one-child-no-income');
  draft.counts.dependentChildren = 2;
  draft.values['dependentChildren.1.netIncome'] = '5000';
  draft.values['dependentChildren.1.claim'] = 'none';
  form.push({ path: 'dependentChildren.1.netIncome' }, { path: 'dependentChildren.1.claim' });
  finish(draft, 'dependentChildren', form);
  const app = session(draft, form);
  expect(app.run()).toMatchObject({ status: 'estimate', outcome: { kind: 'refund', amount: 24741 } });
  app.edit('dependentChildren', d => {
    d.values['dependentChildren.0.claim'] = 'none';
    d.values['dependentChildren.1.claim'] = 'eligibleDependant';
  });
  finish(draft, 'dependentChildren', form);
  expect(app.run().status).toBe('invalid');
  const path = 'eligibleDependantConditions';
  expect(draft.ticks[path]).toEqual({});
  for (const sentence of controls(draft, form).find(c => c.path === path)!.statements!) tick(draft, path, sentence, true);
  finish(draft, 'dependentChildren', form);
  expect(app.run()).toMatchObject({ status: 'estimate', outcome: { kind: 'balanceOwing', amount: 47759 } });
});

test.each(['unsure', 'skip'])('4. changing a reviewed Yes to %s clears evidence and conflicts block', choice => {
  const { draft, form } = fixture('benefits/02-single-parent-child-turns-six');
  const path = 'benefits.ccb';
  const text = forQuestions(draft, form).prompts[path]!.split('\n')[1]!;
  form.find(c => c.path === path)!.statements = [text];
  tick(draft, path, text, true);
  expect(draft.values[path]).toBeUndefined();
  finish(draft, 'benefits', form);
  expect(estimate(draft, form).status).toBe('estimate');
  const app = session(draft, form);
  app.edit('benefits', d => { d.values[path] = choice; });
  expect(draft.ticks[path]).toBeUndefined();
  finish(draft, 'benefits', form);
  const entries = toEntries(draft, form);
  expect(entries.kind === 'ready' && entries.entries.benefits).toHaveProperty('ccb', choice);
  expect(app.run().status).toBe('estimate');
  tick(draft, path, text, true);
  expect(draft.values[path]).toBeUndefined();
  draft.values[path] = choice;
  finish(draft, 'benefits', form);
  expect(toEntries(draft, form).kind).toBe('invalid');
});

test('5. a home is a required saved decision before showing a rental depreciation checklist', () => {
  const { draft, form } = fixture('rental-cca/01-worker-older-building');
  const path = 'rentalIncome.cca.includesHome';
  const confirm = 'rentalIncome.cca.meetsConditions';
  const wording = () => forQuestions(draft, form).prompts[confirm];
  expect(wording()!.split('\n').slice(1)).toHaveLength(3);
  expect(estimate(draft, form)).toMatchObject({ outcome: { amount: 209584 } });
  const app = session(draft, form);
  app.edit('rentalIncome', d => { delete d.values[path]; });
  expect(wording()).toBeUndefined();
  finish(draft, 'rentalIncome', form);
  expect(unfinished(draft, form)).toContain('rentalIncome');
  expect(app.run()).toMatchObject({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ box: path })]) });
  app.edit('rentalIncome', d => { d.values[path] = 'true'; });
  expect(wording()!.split('\n').slice(1)).toHaveLength(10);
  finish(draft, 'rentalIncome', form);
  expect(app.run().status).toBe('invalid');
});

test('7. the count still guards an incomplete list in an additional section definition', () => {
  const { draft, form } = fixture('partnership-slip/06-two-slips-foreign-tax-and-net-capital-loss');
  draft.counts.t5013Slips = 3;
  finish(draft, 't5013Slips', form);
  expect(toEntries(draft, form)).toMatchObject({ kind: 'invalid', problems: [{ field: 't5013Slips' }] });
});
