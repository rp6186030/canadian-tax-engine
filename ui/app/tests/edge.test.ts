import { expect, test } from 'vitest';
import { answerNone, ids, pages, restore, storageKey } from '../answers';
import { finish } from '../entries';
import { dollars, toEntries } from '../entries';
import { estimate, locate, session } from '../estimate';
import { localDraft } from '../storage';
import { fixture, reference } from './fixtures';

test.each([
  ['1,234.5', '1234.50'], ['$1,234.50', '1234.50'], [' $ 1 234 ', '1234.00'],
  ['1\u00a0234.50', '1234.50'], ['1\u202f234', '1234.00'], ['- $1,234.50', '-1234.50'],
  ['000.0', '0.00'], ['-123', '-123.00'], ['90,071,992,547,409.91', '90071992547409.91'],
])('reads %s exactly', (typed, expected) => expect(dollars(typed)).toBe(expected));

test.each(['1.234', '1,23', '1 23', '1,234 567', '1e3', '--1', '1.0.1', '$', ' ', '90,071,992,547,409.92'])
  ('refuses ambiguous or oversized %s', typed => expect(dollars(typed)).toBeUndefined());

test('an explicit blank and a printed zero stay different, and a missing box blocks', () => {
  const { draft, form } = fixture('04-middle');
  const path = 't4Slips.0.box26';
  for (const [typed, expected] of [['', null], ['0.00', '0.00']] as const) {
    draft.values[path] = typed;
    const ready = toEntries(draft, form);
    expect(ready.kind === 'ready' && ready.entries).toHaveProperty('t4Slips.0.box26', expected);
  }
  delete draft.values[path];
  expect(estimate(draft, form).status).toBe('invalid');
});

test('the engine decides where negative amounts are allowed', () => {
  const { draft, form } = fixture('14-rrsp-partial');
  draft.values['rrsp.deductionLimit'] = '-$2,500';
  const refused = estimate(draft, form);
  expect(refused).toMatchObject({ status: 'unsupported', reasons: [
    { page: 'rrsp', box: 'rrsp.deductionLimit', code: 'NEGATIVE_RRSP_LIMIT' },
  ] });
  expect(refused).not.toHaveProperty('outcome');
  draft.values['t4Slips.0.box14'] = '-1.00';
  expect(estimate(draft, form)).toMatchObject({ status: 'invalid', problems: [{ page: 't4Slips', box: 't4Slips.0.box14' }] });
});

test('the whole scope and every page need answers, even after saving', () => {
  const { draft, form } = fixture('04-middle');
  for (const id of ids) {
    const path = 'questions.' + id;
    delete draft.values[path];
    expect(estimate(draft, form).status, path).toBe('invalid');
    answerNone(draft, [id]);
    finish(draft, 'scope', form);
  }
  for (const page of pages(draft)) {
    delete draft.finished[page];
    expect(estimate(draft, form).status, page).toBe('invalid');
    finish(draft, page, form);
  }
  expect(estimate(draft, form).status).toBe('estimate');
});

test.each([
  ['04-middle', 'birthYear'], ['04-middle', 'birthMonth'], ['04-middle', 'maritalStatus'],
  ['04-middle', 'statusChangedIn2025'], ['04-middle', 'pickedAll'], ['04-middle', 'residentOfSaskatchewanAllYear'],
  ['04-middle', 't4Slips.0.box10'], ['04-middle', 't4Slips.0.box28.ei'],
  ['07-multiple-overpaid', 't4Slips.1.hasOtherBoxesOrCodes'], ['07-multiple-overpaid', 't4Slips.1.box14'],
  ['benefits/03-couple-three-children', 'benefits.stable'], ['benefits/03-couple-three-children', 'benefits.children.2.ccb'],
  ['benefits/03-couple-three-children', 'benefits.cgebPartner'], ['14-rrsp-partial', 'rrsp.amountToDeduct'],
  ['t3-slips/01-ordinary-fund', 't3Conditions'], ['partnership-slip/01-employee-limited-business-loss', 't5013Conditions'],
  ['foreign-pension/01-us-social-security-oas-cpp', 'foreignPensions.0.longTerm'],
  ['rental-sale/05-half-owner-keeps-second-rental', 'rentalIncome.cca.classes.0.dispositions.0.housingUnit'],
])('%s without %s has no number', (file, path) => {
  const { draft, form } = fixture(file);
  expect(draft.values[path]).toBeDefined();
  delete draft.values[path];
  const result = estimate(draft, form);
  expect(result).toMatchObject({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ box: path })]) });
  expect(result).not.toHaveProperty('lines');
  expect(result).not.toHaveProperty('outcome');
});

test('a selection change requires confirmation and drops only the excluded entries', () => {
  const { draft, form } = fixture('14-rrsp-partial');
  draft.selected = ['t4Slips'];
  expect(estimate(draft, form).status).toBe('invalid');
  finish(draft, 'pick', form);
  const ready = toEntries(draft, form);
  expect(ready.kind === 'ready' && ready.entries.rrsp).toBeNull();
  expect(ready.leftOut).toContain('rrsp.amountToDeduct');
  expect(draft.values['rrsp.amountToDeduct']).toBe('2000.13');
  draft.selected.push('farming');
  for (const page of pages(draft)) finish(draft, page, form);
  expect(estimate(draft, form).status).toBe('invalid');
});

test('a repeated list cannot shrink, grow, have holes or lose its count silently', () => {
  const { draft, form } = fixture('07-multiple-overpaid');
  for (const counts of [{}, { t4Slips: 0 }, { t4Slips: 1 }, { t4Slips: 3 }]) {
    draft.counts = counts;
    finish(draft, 't4Slips', form);
    expect(estimate(draft, form).status).toBe('invalid');
  }
  draft.counts.t4Slips = 2;
  const hole = form.filter(c => !c.path.startsWith('t4Slips.0.'));
  finish(draft, 't4Slips', hole);
  expect(estimate(draft, hole).status).toBe('invalid');
});

test('an optional group needs a choice and hides even malformed amounts when off', () => {
  const { draft, form } = fixture('self-employment/05-home-office-limited');
  const path = 'selfEmployment.homeOffice';
  form.push({ path, whenOff: 'blank' });
  finish(draft, 'selfEmployment', form);
  expect(estimate(draft, form).status).toBe('invalid');
  draft.parts[path] = false;
  draft.values[path + '.heat'] = '1.234';
  finish(draft, 'selfEmployment', form);
  const ready = toEntries(draft, form);
  expect(ready.kind === 'ready' && ready.entries).toHaveProperty(path, null);
  expect(ready.leftOut).toContain(path + '.heat');
  draft.parts[path] = true;
  finish(draft, 'selfEmployment', form);
  expect(estimate(draft, form)).toMatchObject({ status: 'invalid', problems: [{ box: path + '.heat' }] });
});

test('wrong entries and unsupported reasons point to the matching page and box', () => {
  const { draft, form } = fixture('07-multiple-overpaid');
  draft.values['t4Slips.1.box10'] = 'QC';
  expect(estimate(draft, form)).toMatchObject({
    status: 'unsupported', reasons: [{ field: 't4Slips[1].box10', page: 't4Slips', box: 't4Slips.1.box10' }],
  });
  draft.values['t4Slips.1.box10'] = 'SK';
  draft.values['questions.otherIncome'] = 'true';
  expect(estimate(draft, form)).toMatchObject({
    status: 'unsupported', reasons: [{ page: 'scope', box: 'questions.otherIncome' }],
  });
  const tuition = fixture('combined/02-tuition-after-home-disability');
  tuition.draft.values['tuition.trainingCreditLimit'] = '5001';
  expect(estimate(tuition.draft, tuition.form)).toMatchObject({
    status: 'invalid', problems: [{ page: 'tuition', box: 'tuition.trainingCreditLimit' }],
  });
  expect(locate('birthMonth', draft)).toEqual({ page: 'about', box: 'birthMonth' });
  expect(locate('questions.livedOutsideSaskatchewanAtEndOf2024', draft).page).toBe('about');
  expect(locate('capitalGainsDeduction.history', draft).page).toBe('farmLandSales');
  expect(locate('t5013Conditions', draft).page).toBe('t5013Slips');
  expect(locate('foreignTaxConditions', { ...draft, selected: ['t5Slips'] }).page).toBe('t5Slips');
  expect(locate('pensionFromSpouseDeath', { ...draft, selected: ['t4rifSlips'] }).page).toBe('t4rifSlips');
  expect(locate('input', draft)).toEqual({ page: 'review', box: 'review' });
  const nested = 'rentalIncome.cca.classes[2].dispositions[3].land.proceeds';
  expect(locate(nested, draft)).toEqual({ page: 'rentalIncome', box: 'rentalIncome.cca.classes.2.dispositions.3.land.proceeds' });
});

test('unexpected failures and bad amounts keep the answers private and clear the old estimate', () => {
  const { draft, form } = fixture('04-middle');
  const typed = 'sample-only-private-text';
  const app = session(draft, form);
  expect(app.run().status).toBe('estimate');
  app.edit('t4Slips', d => { d.values['t4Slips.0.box14'] = typed; });
  expect(app.result).toBeUndefined();
  expect(JSON.stringify(app.run())).not.toContain(typed);
  Object.defineProperty(form[0]!, 'path', { get() { throw Error(typed); } });
  expect(app.run()).toEqual({ status: 'error', message: 'We could not work out an estimate. Your entries are kept. Try again.' });
  expect(draft.values['t4Slips.0.box14']).toBe(typed);
});

test('a device copy restores only the draft and keeps names out of engine entries', async () => {
  const { draft, form } = fixture('04-middle');
  draft.displayNames = { first: 'Invented', last: 'Example', partner: 'Partner', child0: 'Child' };
  const map = new Map([['brighttax.2025.draft', 'preview']]);
  const local = localDraft(() => ({
    getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key),
  }));
  expect(local.load().status).toBe('empty');
  expect(await local.save(draft)).toBe(true);
  expect(local.load()).toEqual({ status: 'loaded', draft });
  const ready = toEntries(restore(map.get(storageKey)!)!, form);
  expect(ready.kind === 'ready' && ready.entries).toStrictEqual(reference('04-middle'));
  map.set(storageKey, 'not JSON');
  expect(local.load().status).toBe('incompatible');
  expect(map.get(storageKey)).toBe('not JSON');
  expect(await local.remove('clear')).toBe(true);
  expect([...map]).toEqual([['brighttax.2025.draft', 'preview'],[storageKey+'.revision','1']]);
  const denied = localDraft(() => { throw Error('disabled'); });
  expect(denied.load().status).toBe('unavailable');
  expect(await denied.save(draft)).toBe(false);
  expect(await denied.remove('clear')).toBe(false);
});

test('damaged or unknown saved data cannot inject keys or an old amount', () => {
  const { draft } = fixture('04-middle');
  for (const change of [
    { version: 2 }, { values: { sin: 'x' } }, { values: { 't4Slips.0.box12': 'x' } },
    { values: { 'constructor.prototype': 'x' } }, { values: { 'questions.otherIncome': false } },
    { counts: { t4Slips: -1 } }, { counts: { t4Slips: 1.5 } }, { counts: { t4Slips: 10000 } },
    { counts: {} }, { counts: { 't4Slips.0.box14': 2 } }, { finished: { t4Slips: true } },
    { selected: ['unknown'] }, { selected: ['t4Slips', 't4Slips'] }, { displayNames: { address: 'x' } },
    { ticks: { 't4Slips.0.box14': { sentence: 'true' } } }, { result: { amount: 123 } },
  ]) expect(restore(JSON.stringify({ ...draft, ...change }))).toBeUndefined();
  expect(restore(JSON.stringify(draft).replace('"values":{', '"values":{"__proto__":"bad",'))).toBeUndefined();
});

test('removing and restoring a topic needs both list confirmation and a fresh page review', () => {
  const { draft, form } = fixture('14-rrsp-partial');
  const app = session(draft, form);
  expect(app.run().status).toBe('estimate');
  app.edit('year', d => { d.selected = ['t4Slips']; });
  expect(draft.values.pickedAll).toBeUndefined();
  app.edit('year', d => { d.selected.push('rrsp'); });
  draft.values.pickedAll = 'true';
  finish(draft, 'pick', form);
  finish(draft, 'year', form);
  expect(app.run()).toMatchObject({ status: 'invalid', problems: [{ page: 'rrsp' }] });
  finish(draft, 'rrsp', form);
  expect(app.run().status).toBe('estimate');
  app.edit('about', () => { throw Error('private'); });
  expect(app.result?.status).toBe('error');
  expect(JSON.stringify(app.result)).not.toContain('private');
});
