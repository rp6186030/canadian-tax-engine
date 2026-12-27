import { test, expect } from 'vitest';
import { QUESTIONS } from '../../../engine/input/scope';
import { newDraft, ids } from '../answers';
import { help } from '../topic-help';
import { fresh } from '../employee';
import { invalidateAnswers } from '../dependencies';
import { confirmList, lastChecks, listSignature, reviewed, scopeValues, topicText } from '../scope';
import report from '../scope-review.json';

test('every live question and its covering topic match the line-by-line review', () => {
  expect(Object.keys(report).sort()).toEqual([...ids].sort());
  for (const id of ids) {
    const row = report[id];
    expect(row.ask, id).toBe(QUESTIONS[id].ask);
    if ('id' in row) expect(row.topic, id).toBe(topicText(row.id));
  }
  expect(reviewed()).toBe(true);
});

test('the equipment seller check is explicit in the list and directly asked for businesses and farms', () => {
  const seller = 'Include claims for depreciation (CCA) on equipment bought from a relative, a connected business or anyone else you did not deal with at arm’s length.';
  expect(topicText('selfEmployment')).toContain(seller);
  const chosen = ['t4Slips'];
  const oldList = listSignature(chosen).replace(' ' + seller, '');
  expect(scopeValues(newDraft(), chosen, oldList)).toBeUndefined();
  for (const topic of ['selfEmployment', 'farming']) {
    expect(lastChecks(newDraft(), [topic]).flat().flatMap(group => group.ids)).toContain('selfEmployment');
  }
});

test('a changed scope question about farm deductions blocks even a confirmed T4 list', () => {
  const chosen = ['t4Slips'];
  const signature = listSignature(chosen);
  const row = report.capitalGainsDeduction;
  expect(row.topic).toContain('farm structures');
  expect(topicText('farmCca')).toContain('structures');
  const current = row.ask;
  try {
    row.ask = current.replace('land, buildings or structures', 'land or buildings');
    expect(scopeValues(newDraft(), chosen, signature)).toBeUndefined();
  } finally { row.ask = current; }
});

test('only the exact confirmed list covers inapplicable questions, without changing the draft', () => {
  const chosen = ['t4Slips'];
  const draft = newDraft();
  const signature = listSignature(chosen);
  expect(scopeValues(draft, chosen, '')).toBeUndefined();
  expect(scopeValues(draft, chosen, signature.replace('Wage-loss', 'Replacement'))).toBeUndefined();
  expect(scopeValues(draft, [...chosen, 'rrsp'], signature)).toBeUndefined();
  const values = scopeValues(draft, chosen, signature)!;
  expect(lastChecks(draft, chosen)).toHaveLength(4);
  expect(Object.keys(values)).toHaveLength(83);
  expect(values['questions.foreignPropertyReporting']).toBeUndefined();
  expect(values['questions.otherIncome']).toBeUndefined();
  expect(values['questions.livedOutsideSaskatchewanAtEndOf2024']).toBeUndefined();
  expect(draft.values).toEqual({});
  const prior = report.rrspTransfer.ask;
  try {
    report.rrspTransfer.ask = 'changed';
    expect(scopeValues(draft, chosen, signature)).toBeUndefined();
  } finally { report.rrspTransfer.ask = prior; }
});

test('every employee has to answer the T1135 question separately', () => {
  const groups = lastChecks(newDraft(), ['t4Slips']).flat();
  expect(groups.filter(group => group.ids.includes('foreignPropertyReporting')).map(group => group.ids))
    .toEqual([['foreignPropertyReporting']]);
});

test('a direct answer survives removal of the box that first triggered its question', () => {
  const draft = newDraft();
  const chosen = ['t4Slips'];
  draft.values['t4Slips.0.box46'] = '100';
  draft.values['questions.donations'] = 'true';
  delete draft.values['t4Slips.0.box46'];
  expect(lastChecks(draft, chosen).flat().flatMap(group => group.ids)).toContain('donations');
  expect(scopeValues(draft, chosen, listSignature(chosen))!['questions.donations']).toBe('true');
});

test('the list requires More and an empty search, including after a reviewed wording change', () => {
  const chosen = ['t4Slips'];
  const signature = confirmList(chosen, true, true, '');
  expect(confirmList(chosen, true, false, '')).toBe('');
  expect(confirmList(chosen, true, true, 'rrsp')).toBe('');
  const row = report.rdspIncome;
  const before = help.rdspRepayment!;
  const old = row.topic;
  try {
    help.rdspRepayment = 'New wording';
    expect(reviewed()).toBe(false);
    row.topic = topicText(row.id);
    expect(reviewed()).toBe(true);
    expect(scopeValues(newDraft(), chosen, signature)).toBeUndefined();
  } finally { row.topic = old; help.rdspRepayment = before; }
});

test('age, expenses and rebate answers trigger direct checks', () => {
  const d = newDraft();
  const direct = (...chosen: string[]) => lastChecks(d, chosen).flat().flatMap(g => g.ids);
  for (const year of ['1955', '1958', '1960']) {
    d.values.birthYear = year;
    expect(direct('t4Slips')).toContain('cpt30ElectionOrRevocation');
  }
  for (const topic of ['otherDues', 'employmentExpenses', 't5013Slips', 'employeeGstRebate'])
    expect(direct('t4Slips', topic)).toContain('gstHstRebate');
  d.values['questions.otherLine10400Income'] = 'true';
  expect(direct('t4Slips')).toContain('gstHstRebate');
});

test.each([
  ['box86', 'securityOptions'], ['box42', 'gstHstRebate'], ['box77', 'gstHstRebate'],
  ['box46', 'donations'], ['box52', 'pensionIncome'], ['box38', 'securityOptions'],
  ['box44', 'gstHstRebate'], ['box67', 'rrspTransfer'], ['box77', 'employmentExpenses'],
  ['box28.cppQpp', 'cpt20Election'], ['birthYear', 'minorT5Dividends'], ['maritalStatus', 'partnerApart'],
])('%s needs a direct answer for %s', (key, question) => {
  const draft = newDraft();
  if (key === 'birthYear') draft.values.birthYear = '2010';
  else if (key === 'maritalStatus') draft.values.maritalStatus = 'married';
  else draft.values['t4Slips.1.' + key] = key.includes('.') ? 'true' : '0.00';
  const list = ['t4Slips'];
  expect(lastChecks(draft, list).flat().flatMap(g => g.ids)).toContain(question);
  expect(scopeValues(draft, list, listSignature(list))!['questions.' + question]).toBeUndefined();
});

test('only gains and the foreign gain footnote trigger the sale checks, never a beneficiary code', () => {
  const draft = newDraft();
  const visible = (id: string) => lastChecks(draft, [id]).flat().flatMap(g => g.ids);
  draft.values['t3Slips.0.box18'] = '1';
  expect(visible('t3Slips')).not.toContain('capitalGains');
  for (const key of ['t3Slips.0.box21','t3Slips.0.foreignCapitalGains','t5Slips.0.box18']) {
    draft.values[key] = '1';
    expect(visible(key.split('.')[0]!)).toContain('capitalGainsDeduction');
    delete draft.values[key];
  }
  expect(visible('rrsp')).toContain('partnerPlanContributions');
  expect(visible('t4eSlips')).toContain('benefitsOutsideSlips');
  expect(visible('t5Slips')).toContain('sharedDividends');
});

test('the T5 age answer exists only on the calculation copy for an adult', () => {
  const d = newDraft();
  const chosen = ['t5Slips'];
  const answer = () => scopeValues(d, chosen, listSignature(chosen))?.['questions.minorT5Dividends'];
  expect(answer()).toBeUndefined();
  d.values.birthYear = '2007';
  expect(answer()).toBe('false');
  expect(d.values['questions.minorT5Dividends']).toBeUndefined();
  d.values.birthYear = '2008';
  expect(answer()).toBeUndefined();
  expect(lastChecks(d, chosen).flat().flatMap(g => g.ids)).toContain('minorT5Dividends');
});

test('each edit reopens only the checks triggered by that topic, leaving unconditional answers intact', () => {
  const d = newDraft();
  d.values.birthYear = '2008';
  d.values['t5Slips.0.box18'] = '100';
  d.values['t4Slips.0.box46'] = '100';
  const unchanged = ['employmentIncomeNotOnT4','employerPrpp','foreignPropertyReporting','otherDeductions'];
  const affected = {
    t5Slips: ['minorT5Dividends','capitalGains','sharedDividends','otherInvestmentIncome'],
    birthYear: ['minorT5Dividends'], t4Slips: ['donations'], rrsp: ['rrspTransfer'],
    t3Slips: ['otherInvestmentIncome','sharedDividends','partXii2Credit'], t4eSlips: ['benefitsOutsideSlips'],
  };
  for (const [topic, removed] of Object.entries(affected)) {
    const all = new Set([...unchanged,...Object.values(affected).flat()]);
    for (const key of all) d.values['questions.' + key] = 'false';
    d.finished.scope = 'done';
    invalidateAnswers({ ...fresh(), draft:d }, topic === 'birthYear' ? topic : topic + '.count');
    expect(d.finished.scope).toBeUndefined();
    for (const key of all) expect(d.values['questions.' + key],topic+' '+key).toBe(removed.includes(key) ? undefined : 'false');
  }
});
