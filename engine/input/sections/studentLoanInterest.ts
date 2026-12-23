// 2025 T1 31900 and SK428 58520. CRA "Line 31900", tax year 2025, checked 2026-12-23:
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31900-interest-paid-on-your-student-loans.html
import type { Cents } from '../../money';
import type { Section } from '../section';

export const STUDENT_LOAN_INTEREST_QUESTION =
  'How much eligible student loan interest do you choose to claim for 2025? Enter only interest actually paid in 2025 or the preceding five years that you have not claimed before. Use the oldest unused interest first. You must be the student legally responsible for the loan, even if someone else paid the interest for you. The loan must be for post-secondary education under the Canada Student Loans Act, Canada Student Financial Assistance Act, Apprentice Loans Act, or a similar provincial or territorial law. Do not include private loans, loans combined, renegotiated or reconsolidated with another loan, or interest paid because of a court judgment for failing to repay. Keep your supporting documents. Say none if you have no eligible interest to claim.';

export const studentLoanInterest: Section<Cents | null> = {
  none: null,
  read: (reader, raw, path) => reader.money({ [path]: raw }, path, ''),
  reasons: () => [],
  warnings: () => [],
  feeds: () => [],
};
