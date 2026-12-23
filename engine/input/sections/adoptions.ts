// Adoption expenses, T1 line 31300 (Saskatchewan has no provincial adoption credit: $0 for 2025).
// Conditions and maximum, checked 2026-12-23: canada.ca "Line 31300 - Adoption expenses"
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31300-adoption-expenses.html
import { cents, minCents, subtract, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type AdoptionChildInput = {
  readonly expenses: Cents; // total eligible expenses for this child across both parents
  readonly reimbursed: Cents; // reimbursements or assistance received or entitled to be received
  readonly claimedByOtherParent: Cents; // amount claimed by the other parent for this child
  readonly finalizedIn2025: boolean; // confirms the adoption period ended in 2025 and all CRA rules are met
};

// 2025 federal per-child maximum for input validation (checkInput has no access to rate files;
// tested against data/2025/federal.json in tests/data/home-adoption-2025.test.ts).
export const ADOPTION_MAX_PER_CHILD_2025 = cents(1_958_000);

export const ADOPTION_EXPENSES_QUESTION =
  'For each eligible child, enter the total eligible adoption expenses across both parents for the entire adoption period, even if the adoption took more than one year.';

export const ADOPTION_REIMBURSED_QUESTION =
  'Enter the total reimbursements or other forms of assistance that you or anyone else received, or is entitled to receive, for this child\'s adoption expenses. This cannot be more than the total eligible expenses for the child. Enter "0.00" if there were none.';

export const ADOPTION_CLAIMED_BY_OTHER_PARENT_QUESTION =
  'Enter the amount claimed by the other parent on line 31300 for this child. The combined claim for the child cannot be more than the lesser of the net eligible expenses (expenses minus reimbursements) and $19,580.00. Enter "0.00" if no one else is claiming an amount for this child.';

// The yes or no question behind finalizedIn2025.
export const ADOPTION_CONDITIONS_QUESTION =
  'Answer yes only if all of this is true for this child. You adopted this child, and the child was under 18 years of age when the adoption order was issued or recognized by a government in Canada. The adoption period ended in 2025. The adoption period ends on the later of when an adoption order is issued or recognized by a government in Canada and when the child first starts to live permanently with you. The expenses were incurred during the adoption period, starting on the earliest of when an application was made to register with a provincial or territorial ministry responsible for adoption or an adoption agency licensed by a provincial or territorial government, or when an application related to the adoption was made to a Canadian court. The expenses are eligible adoption expenses related to the child: fees paid to an adoption agency licensed by a provincial or territorial government, court costs and legal and administrative expenses related to an adoption order for the child, reasonable and necessary travel and living expenses of the child and the adoptive parents, document translation fees, mandatory fees paid to a foreign institution, mandatory expenses paid for the child\'s immigration, or other reasonable expenses related to the adoption required by a provincial or territorial government or a licensed adoption agency.';

export const ADOPTION_CONDITIONS_REASON: Reason = {
  code: 'ADOPTION_CONDITIONS_NOT_MET', cra: 'T1 line 31300',
  message: 'Adoption expenses can only be claimed in the year the adoption period ends, and every other condition in the question must be met. No estimate is shown. Remove any child whose adoption does not qualify for 2025.',
};

const KEYS = ['expenses', 'reimbursed', 'claimedByOtherParent', 'finalizedIn2025'];
const at = (path: string, index: number): string => `${path}[${index}]`;

function readChild(reader: Reader, raw: unknown, path: string, otherYear: boolean): AdoptionChildInput | undefined {
  const obj = reader.object(raw === undefined ? null : raw, path, KEYS);
  if (obj === undefined) return undefined;
  const expenses = reader.requiredMoney(obj, 'expenses', path);
  const reimbursed = reader.requiredMoney(obj, 'reimbursed', path);
  const claimedByOtherParent = reader.requiredMoney(obj, 'claimedByOtherParent', path);
  const finalizedIn2025 = reader.boolean(obj, 'finalizedIn2025', path);
  if (!otherYear && expenses !== undefined && reimbursed !== undefined) {
    if (reimbursed > expenses) {
      reader.fail(join(path, 'reimbursed'), 'Reimbursements cannot be more than the eligible adoption expenses for the child.');
      if (claimedByOtherParent !== undefined && claimedByOtherParent > ADOPTION_MAX_PER_CHILD_2025) {
        reader.fail(join(path, 'claimedByOtherParent'), 'The amount claimed by the other parent cannot be more than the lesser of the net eligible expenses and $19,580.00 for the child.');
      }
    } else if (claimedByOtherParent !== undefined && claimedByOtherParent > minCents(subtract(expenses, reimbursed), ADOPTION_MAX_PER_CHILD_2025)) {
      reader.fail(join(path, 'claimedByOtherParent'), 'The amount claimed by the other parent cannot be more than the lesser of the net eligible expenses and $19,580.00 for the child.');
    }
  }
  if (expenses === undefined || reimbursed === undefined
    || claimedByOtherParent === undefined || finalizedIn2025 === undefined) {
    return undefined;
  }
  return { expenses, reimbursed, claimedByOtherParent, finalizedIn2025 };
}

export const adoptions: Section<readonly AdoptionChildInput[]> = {
  none: [],
  read: (reader, raw, path, otherYear) => {
    if (!Array.isArray(raw)) return reader.fail(path, 'This is required. Enter an empty list if you have no adoption expenses.');
    const children: AdoptionChildInput[] = [];
    for (let index = 0; index < raw.length; index++) {
      const child = readChild(reader, Object.hasOwn(raw, index) ? raw[index] : undefined, at(path, index), otherYear);
      if (child !== undefined) children.push(child);
    }
    return children;
  },
  reasons: (children, path) => children.flatMap((child, index) =>
    (child.expenses > ZERO && !child.finalizedIn2025
      ? [reasonAt(join(at(path, index), 'finalizedIn2025'), ADOPTION_CONDITIONS_REASON)]
      : [])),
  warnings: () => [],
  feeds: () => [], // added calculation works out T1 line 31300
};
