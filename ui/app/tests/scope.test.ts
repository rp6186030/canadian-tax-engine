import { test, expect } from 'vitest';
import { QUESTIONS } from '../../../engine/input/scope';
import { newDraft, ids } from '../answers';
import { lastChecks, listSignature, reviewed, scopeValues, topicText } from '../scope';
import report from '../scope-review.json';

test('every live question and its covering topic match the line-by-line review', () => {
  expect(reviewed()).toBe(true);
  expect(Object.keys(report).sort()).toEqual([...ids].sort());
  for (const id of ids) {
    const row = report[id];
    expect(row.ask, id).toBe(QUESTIONS[id].ask);
    if ('id' in row) expect(row.topic, id).toBe(topicText(row.id));
  }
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
  expect(Object.keys(values)).toHaveLength(84);
  expect(values['questions.otherIncome']).toBeUndefined();
  expect(values['questions.livedOutsideSaskatchewanAtEndOf2024']).toBeUndefined();
  expect(draft.values).toEqual({});
  const prior = report.rrspTransfer.ask;
  try {
    report.rrspTransfer.ask = 'changed';
    expect(scopeValues(draft, chosen, signature)).toBeUndefined();
  } finally { report.rrspTransfer.ask = prior; }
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

test.each([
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
