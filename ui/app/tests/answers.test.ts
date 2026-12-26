import { expect, test } from 'vitest';
import { newDraft, answerNone } from '../answers';
import { finish } from '../entries';
import { estimate } from '../estimate';
import { fixture } from './fixtures';

test('a new person never gets a number with an unanswered question', () => {
  const fresh = newDraft();
  expect(estimate(fresh).status).toBe('invalid');
  const { draft, form } = fixture('04-middle');
  delete draft.values['questions.otherIncome'];
  expect(estimate(draft, form).status).toBe('invalid');
});

test('opening and leaving every page untouched answers nothing', () => {
  const draft = newDraft();
  const form = [] as const;
  for (const page of ['about', 'year', 'pick', 'scope'] as const) finish(draft, page);
  expect(estimate(draft, form).status).toBe('invalid');
});

test('None covers only the questions shown at the time', () => {
  const { draft, form } = fixture('04-middle');
  delete draft.values['questions.otherIncome'];
  answerNone(draft, ['indianActExemptIncome']);
  finish(draft, 'scope');
  expect(estimate(draft, form).status).toBe('invalid');
});
