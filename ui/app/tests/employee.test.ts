import { expect, test } from 'vitest';
import { answerNone } from '../answers';
import { finish } from '../entries';
import { checks, choose, employeeResult, fresh, issues, pending, resize, slipSignature, validEmployee } from '../employee';
import { listSignature, titles } from '../scope';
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
  s.slips[0] = slipSignature;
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

test('every other topic blocks the estimate, even if the list was confirmed', () => {
  const s = complete();
  for (const id of Object.keys(titles)) if (id !== 't4Slips') {
    choose(s, id, true);
    s.list = listSignature(s.chosen);
    finish(s.draft, 'pick');
    expect(issues(s, 'pick')[0]?.field).toBe('topic-' + id);
    expect(employeeResult(s)).toBeUndefined();
    choose(s, id, false);
  }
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
  s.slips[0] = '';
  expect(employeeResult(s)).toBeUndefined();
  s.slips[0] = slipSignature;
  s.list += 'new';
  expect(employeeResult(s)).toBeUndefined();
});
