import { expect, test } from 'vitest';
import { answerNone } from '../answers';
import { finish } from '../entries';
import { checks, choose, employeeResult, fresh, hasPremiums, issues, pending, resize, slipSignature, validEmployee } from '../employee';
import { listSignature, titles } from '../scope';
import { supported } from '../forms';
import { fixture } from './fixtures';

function complete() {
  const s = fresh();
  const { draft } = fixture('04-middle');
  s.province = 'Saskatchewan';
  s.children = 'false';
  choose(s, 't4Slips', true);
  for (const [key, value] of Object.entries(draft.values))
    if (value && key !== 'pickedAll' && (!key.startsWith('questions.') || key.includes('livedOutside')) && !key.includes('box28'))
      s.draft.values[key] = value;
  s.slips.t4Slips[0] = slipSignature;
  s.list = listSignature(s.chosen);
  for (const group of checks(s).flat()) answerNone(s.draft, group.ids);
  s.checked = JSON.stringify(checks(s));
  for (const page of ['about', 'year', 'pick', 't4Slips', 'scope'] as const) finish(s.draft, page);
  return s;
}

test('the full confirmed flow calculates without saving any derived answers', () => {
  const s = complete();
  expect(pending(s)).toEqual([]);
  const before = JSON.stringify(s);
  expect(employeeResult(s)).toMatchObject({ status: 'estimate', outcome: { kind: 'balanceOwing', amount: 700409 } });
  expect(JSON.stringify(s)).toBe(before);
  expect(s.draft.values['t4Slips.0.box28.ei']).toBeUndefined();
  expect(s.draft.values['questions.tuitionEligibilityUncertain']).toBeUndefined();
  for (const step of ['year', 'about', 'pick', 't4Slips', 'scope'] as const) {
    const copy = structuredClone(s);
    delete copy.draft.finished[step];
    expect(employeeResult(copy)).toBeUndefined();
  }
});

test('a missing T1135 answer stops at Review and Yes restores the T1135 warning', () => {
  const s = complete();
  const field = 'questions.foreignPropertyReporting';
  delete s.draft.values[field];
  expect(employeeResult(s)).toBeUndefined();
  expect(pending(s)).toContainEqual({ step: 'scope', box: field });
  s.draft.values[field] = 'true';
  const result = employeeResult(s);
  expect(result?.status === 'estimate' && result.checklist.some(item => item.message.includes('T1135'))).toBe(true);
});

test('every other topic blocks the estimate, even if the list was confirmed', () => {
  const s = complete();
  for (const id of Object.keys(titles)) if (!supported(id)) {
    choose(s, id, true);
    s.list = listSignature(s.chosen);
    finish(s.draft, 'pick');
    expect(issues(s, 'pick')[0]?.field).toBe('topic-' + id);
    expect(employeeResult(s)).toBeUndefined();
    choose(s, id, false);
  }
});

test('an employment code stops at box 29 before a missing box 14', () => {
  const s = complete();
  const path = 't4Slips.0.box29';
  s.draft.values[path] = '';
  expect(employeeResult(s)?.status).toBe('estimate');
  delete s.draft.values['t4Slips.0.box14'];
  for (const code of ['11','12','13','14','15','16','17','00','unknown']) {
    s.draft.values[path] = code;
    expect(issues(s, 't4Slips')).toEqual([{ field: path, message: expect.stringContaining('employment code') }]);
    expect(employeeResult(s)).toBeUndefined();
  }
});

test('premiums need a decision on each T4 and a medical claim stops', () => {
  const s = complete();
  const field = 't4Slips.0.claim85';
  expect(hasPremiums(s)).toBe(false);
  for (const amount of ['0.00', '1300']) {
    s.draft.values['t4Slips.0.box85'] = amount;
    delete s.draft.values[field];
    finish(s.draft, 't4Slips');
    expect(hasPremiums(s)).toBe(true);
    expect(pending(s)[0]?.box).toBe(field);
    expect(employeeResult(s)).toBeUndefined();
    s.draft.values[field] = 'true';
    expect(issues(s, 't4Slips')[0]?.message).toContain('Add Medical expenses');
    expect(employeeResult(s)).toBeUndefined();
    s.draft.values[field] = 'false';
    expect(employeeResult(s)?.status).toBe('estimate');
  }
  s.children = 'true';
  expect(issues(s, 'about')[0]?.message).toContain('Canada Child Benefit is separate');
  choose(s, 'dependentChildren', true);
  expect(issues(s, 'pick')[0]?.message).toContain('Canada Child Benefit is separate');
});

test('missing and bad boxes stay visible, including on a second slip', () => {
  const s = complete();
  resize(s, 2);
  expect(issues(s, 't4Slips')[0]?.field).toBe('t4Slips.1.box10');
  s.draft.values['t4Slips.1.box14'] = '1,23';
  expect(issues(s, 't4Slips').map(p => p.field)).toContain('t4Slips.1.box14');
  resize(s, 1);
  expect(s.draft.values['t4Slips.1.box14']).toBeUndefined();
  s.draft.values['t4Slips.0.hasOtherBoxesOrCodes'] = 'true';
  expect(issues(s, 't4Slips')[0]?.message).toContain('cannot give an estimate');
  expect(employeeResult(s)).toBeUndefined();
});

test('reject broken saved copies and never calculate from a stale confirmation', () => {
  const s = complete();
  for (const change of [{ version: 1 }, { draft: {} }, { place: 'constructor' }, { chosen: [] }, { slips: [] },
    { chosen: ['t4Slips', 'unknown'] }, { result: {} }]) expect(validEmployee({ ...s, ...change })).toBe(false);
  const previous = s.checked;
  s.checked = '';
  expect(employeeResult(s)).toBeUndefined();
  s.checked = previous;
  s.slips.t4Slips[0] = '';
  expect(employeeResult(s)).toBeUndefined();
  s.slips.t4Slips[0] = slipSignature;
  s.list += 'new';
  expect(employeeResult(s)).toBeUndefined();
});
