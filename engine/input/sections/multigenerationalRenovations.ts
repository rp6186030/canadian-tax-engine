// Schedule 12 E (25), pages 1 to 3; CRA eligibility, expenses and claiming pages.
// Sources and the unresolved 2023 expense-date conflict: docs/multigenerational-2025.md.
import federal from '../../../data/2025/federal.json';
import { add, minCents, parseDollars, subtract, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type MultigenerationalRenovationInput = {
  readonly expenses: Cents;
  readonly reimbursed: Cents;
  readonly claimedByOthers: Cents;
  readonly meetsConditions: boolean;
};

// checkInput has no rate-file argument. Read its 2025 validation limit from the same data file.
const maximum = () => parseDollars(federal.values.multigenerationalExpensesMax.amount);

export const MULTIGENERATIONAL_EXPENSES_QUESTION =
  'Enter one row for each qualifying renovation, even if it houses more than one qualifying individual. Enter your qualifying expenses, including applicable taxes, before reimbursements. If you are a trust beneficiary, also include once the qualifying trust amount notified to you that is reasonably attributable to the dwelling. Do not enter another individual\'s expenses. Enter an empty list if you have no claim.';
export const MULTIGENERATIONAL_REIMBURSED_QUESTION =
  'Enter the part of your expenses that was reimbursed or can reasonably be considered reimbursed. Include assistance received or receivable and related rebates, including GST/HST rebates. Enter "0.00" if none.';
export const MULTIGENERATIONAL_OTHERS_QUESTION =
  'Enter the eligible expenses other eligible individuals are claiming for this same renovation, not their tax credits. This can exceed your own expenses, but cannot exceed the shared $50,000 limit. Enter "0.00" if none.';

export const MULTIGENERATIONAL_CONDITIONS_QUESTION = [
  'Answer yes only if every statement below is true. Answer no if you are unsure; BrightTax will give a reason and no estimate.',
  'You were resident in Canada throughout 2025.',
  'The renovation was completed in 2025. The renovation period starts with the first qualifying expense and ends when the work is complete, such as at final inspection.',
  'The qualifying individual was at least 65 at the end of 2025, or at least 18 and eligible for the disability tax credit during 2025 (including someone who would qualify without the attendant-care restriction).',
  'A qualifying relation was at least 18 at the end of 2025. They were a parent, grandparent, child, grandchild, brother, sister, aunt, uncle, niece or nephew of the qualifying individual or their cohabiting spouse or common-law partner at some time in 2025.',
  'You are the qualifying individual, their cohabiting spouse or common-law partner at some time in 2025, or a qualifying relation, and you normally live, or intend to normally live, in the dwelling within 12 months after completion. This means making it your usual home, not just visiting or staying temporarily. Alternatively, you are a qualifying relation who owns the dwelling or is a beneficiary of the trust that owns it; this ownership route does not require you to live there.',
  'The dwelling is in Canada. At some time in 2025, it was owned, alone or jointly, by the qualifying individual or a qualifying relation, or by a trust of which either is a beneficiary.',
  'Both the qualifying individual and a qualifying relation normally live, or reasonably expect to normally live, in the dwelling within 12 months after completion. They will make it their usual home, not just visit or stay temporarily.',
  'The land included is no more than half a hectare (1.24 acres), unless more is needed to use and enjoy the home.',
  'The renovation is lasting and integral to the dwelling. It creates a secondary unit so the qualifying individual can normally live with a qualifying relation; either may occupy the secondary unit.',
  'The secondary unit is self-contained, with a private entrance and its own kitchen, bathroom and sleeping area. It meets applicable local permits, codes, by-laws and other requirements. It is newly built or made from space that did not already meet the local requirements for a secondary unit. A separate building on the same land can qualify.',
  'Only this one renovation is being claimed for the qualifying individual in their lifetime. You have not entered the same renovation twice or claimed another renovation for that individual.',
  'Each person sharing the claim is eligible and claims only expenses they incurred or qualifying trust expenses attributed and notified to them. The shared expense limit is $50,000 for this renovation, even if it houses more than one qualifying individual. Your claims follow the portions you agreed on, or those decided by the Minister of National Revenue.',
  'Your expenses are reasonable, directly relate to this renovation and were paid or incurred before the renovation period ended.',
  'Every expense entered was paid or incurred after December 31, 2023. If any were paid or incurred in 2023, answer no and ask the CRA: the 2025 Schedule 12 page 2 allows them, but the CRA expenses page does not, so BrightTax gives no estimate. Expenses from 2022 or earlier do not qualify.',
  'For expenses incurred by a trust of which you are a beneficiary, the trust notified you of the amount reasonably attributable to the dwelling, and the expense would qualify if you had incurred it yourself.',
  'You have excluded your own labour and tools, annual, recurring or routine repairs or maintenance, household appliances, home-entertainment electronics, housekeeping, security monitoring, gardening, outdoor maintenance, similar services and financing costs.',
  'Anyone supplying goods or services who is related to the qualifying individual or an eligible individual, or otherwise not dealing at arm\'s length with them, is registered for GST/HST.',
  'You have receipts and records showing the supplier, business address and GST/HST number if any, the type and quantity of goods or services, the goods and purchase and delivery dates, or the work, address and dates, the invoice amount and proof of payment. Keep these records; do not enter identifying details here.',
  'You have entered all reimbursements, assistance received or receivable and related rebates separately.',
  'None of these expenses is also claimed as medical expenses or home accessibility expenses (line 31285). If you enter a home accessibility claim too, BrightTax accepts both only on your confirmation that their expenses do not overlap. If you enter a medical expense claim too, its expenses must not overlap this claim.',
  'The Saskatchewan home renovation credit is separate. Its eligible expenses are not reduced by other tax credits or grants; BrightTax does not refuse both claims just because both are entered. The MHRTC reimbursement rule still applies.',
  'No eligible or qualifying individual died in 2025. BrightTax does not yet apply the special MHRTC rules for a death.',
].map(sentence => `- ${sentence}`).join('\n');

export const MULTIGENERATIONAL_CONDITIONS_REASON: Reason = {
  code: 'MULTIGENERATIONAL_CONDITIONS_NOT_MET', cra: 'T1 line 45355; Schedule 12',
  message: 'Every MHRTC condition in the question must be confirmed. No estimate is shown. If any expense was paid or incurred in 2023, ask the CRA: Schedule 12 page 2 allows it, but the CRA expenses page does not. Expenses from 2022 or earlier do not qualify. Check any uncertain condition before answering yes; special rules for a death are not supported.',
};

function readRenovation(reader: Reader, raw: unknown, path: string, otherYear: boolean): MultigenerationalRenovationInput | undefined {
  const obj = reader.object(raw, path, ['expenses', 'reimbursed', 'claimedByOthers', 'meetsConditions']);
  if (obj === undefined) return undefined;
  const expenses = reader.requiredMoney(obj, 'expenses', path);
  const reimbursed = reader.requiredMoney(obj, 'reimbursed', path);
  const claimedByOthers = reader.requiredMoney(obj, 'claimedByOthers', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  if (!otherYear) {
    if (expenses !== undefined && reimbursed !== undefined && reimbursed > expenses) {
      reader.fail(join(path, 'reimbursed'), 'Reimbursements included in line 1 cannot exceed your expenses (Schedule 12, line 2).');
    }
    if (claimedByOthers !== undefined && claimedByOthers > maximum()) {
      reader.fail(join(path, 'claimedByOthers'), 'Other claims cannot exceed the shared expense limit (Schedule 12, lines 4 to 6).');
    }
  }
  if (expenses === undefined || reimbursed === undefined || claimedByOthers === undefined || meetsConditions === undefined) return undefined;
  return { expenses, reimbursed, claimedByOthers, meetsConditions };
}

export const multigenerationalRenovations: Section<readonly MultigenerationalRenovationInput[]> = {
  none: [],
  read: (reader, raw, path, otherYear) => {
    if (raw === null) return [];
    if (!Array.isArray(raw)) return reader.fail(path, 'This is required. Enter an empty list if you have no multigenerational renovation claim.');
    const renovations: MultigenerationalRenovationInput[] = [];
    let total = ZERO;
    for (let index = 0; index < raw.length; index++) {
      const itemPath = `${path}[${index}]`;
      const item = readRenovation(reader, Object.hasOwn(raw, index) ? raw[index] : undefined, itemPath, otherYear);
      if (item === undefined) continue;
      renovations.push(item);
      if (!otherYear && item.reimbursed <= item.expenses && item.claimedByOthers <= maximum()) {
        try {
          total = add(total, minCents(subtract(item.expenses, item.reimbursed), subtract(maximum(), item.claimedByOthers)));
        } catch {
          reader.fail(itemPath, 'The total qualifying expenses are too large. Check the renovation amounts.');
        }
      }
    }
    return renovations;
  },
  reasons: (items, path) => items.flatMap((item, index) => item.expenses > ZERO && !item.meetsConditions
    ? [reasonAt(`${path}[${index}].meetsConditions`, MULTIGENERATIONAL_CONDITIONS_REASON)] : []),
  warnings: () => [],
  feeds: () => [],
};
