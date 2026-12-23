// Complete, reviewed instructions are frozen, not just keywords that survive a reversal of meaning.
// Check any intentional snapshot change against CRA Folio S1-F2-C2 and the 2025 schedules first.
import { expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { STUDENT_LOAN_INTEREST_QUESTION } from '../../engine/input/sections/studentLoanInterest';
import { TUITION_AMOUNT_QUESTIONS, TUITION_ENROLMENT_QUESTIONS, TUITION_QUESTION } from '../../engine/input/sections/tuition';

test('every eligibility sentence retains its complete reviewed meaning', () => {
  expect({
    opening: TUITION_QUESTION,
    amounts: TUITION_AMOUNT_QUESTIONS,
    enrolment: TUITION_ENROLMENT_QUESTIONS,
    priorResidence: QUESTIONS.livedOutsideSaskatchewanAtEndOf2024,
    uncertainty: QUESTIONS.tuitionEligibilityUncertain,
    studentLoanInterest: STUDENT_LOAN_INTEREST_QUESTION,
  }).toMatchSnapshot();
});

test('excluded living costs and unresolved eligibility cannot be reversed', () => {
  expect(TUITION_AMOUNT_QUESTIONS.canadianFees).toContain('Other costs: do not add rent, meals, travel, parking, social activities, withdrawal penalties or equipment you keep.');
  expect(TUITION_AMOUNT_QUESTIONS.canadianFees).toContain('If you cannot confirm the eligible amount after any exclusion, answer yes to the question about unresolved tuition eligibility.');
  expect(QUESTIONS.tuitionEligibilityUncertain.ask).toBe('Are you unable to confirm that a tuition or examination fee qualifies under the instructions, or do you need a special case that the instructions do not cover? Answer yes if you cannot confirm the eligible amount, institution, course, funding or required documents. Do not guess or enter an unverified amount. Answer no if there are no such fees or all entered fees are confirmed.');
});
