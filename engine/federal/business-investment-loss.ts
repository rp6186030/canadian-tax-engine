// T1436 (2025) pages 1–2, T1 E (25) page 4 and T1A E (25) Part 2. Checked 2026-12-25.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { businessLossReduction, type BusinessInvestmentLoss } from '../input/sections/businessInvestmentLoss';
import { subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import { UnsupportedError } from '../unsupported-error';
import { beforeLossClaims } from './security-options';
import { federalRates, show, worksheet } from './worksheet';

const part = 'Line 21700';
const entry = (key: keyof BusinessInvestmentLoss) => ({ input: 'businessInvestmentLoss.' + key });

// Schedule 3 needs row 17 before T1 reaches Step 3. Write the worksheet once, even
// when the reduction is zero and the return has no other capital gains or losses.
export function businessInvestmentReduction(draft: Draft, loss: BusinessInvestmentLoss | null) {
  if (!loss) return null;
  const sheet = worksheet(draft.taxYear, 'T1436', part, draft.lines);
  const { remaining, reduction } = businessLossReduction(loss);
  const history = loss.priorDeductions ? [
    sheet.money('7', 'Total of all capital gains deductions claimed from 1985 to 2024', loss.priorDeductions,
      'Total from lines 1 to 6 after applying their factors', [entry('priorDeductions')]),
    sheet.money('14', 'Add lines 8 to 13.', loss.priorReductions,
      'Earlier reductions from Schedule 3', [entry('priorReductions')]),
  ] : [];
  const fifteen = sheet.money('15', 'Total of all other business investment loss reductions for 1986 to 2024', remaining,
    history.length ? `${show(loss.priorDeductions)} minus ${show(loss.priorReductions)}` : 'No earlier capital gains deduction, so zero',
    history.length ? history : [entry('priorDeductions')]);
  const sixteen = sheet.money('16', 'Business investment loss in 2025', loss.grossLoss,
    'Full qualifying loss before the reduction', [entry('grossLoss'), entry('meetsConditions'), entry('election')]);
  return sheet.money('17', 'Enter whichever is less: amount from line 15 or line 16.', reduction,
    `Lesser of ${show(remaining)} and ${show(loss.grossLoss)}`, [fifteen, sixteen]);
}

export const allowableBusinessInvestmentLoss: AddedLine = ({ businessInvestmentLoss }, files) => draft => {
  if (!businessInvestmentLoss) return null;
  const sheet = worksheet(draft.taxYear, 'T1436', part, draft.lines);
  const gross = draft.get('T1436', '16', part);
  const reduction = draft.get('T1436', '17', part);
  const eighteen = sheet.money('18', 'Business investment loss reduction', subtract(gross.amount, reduction.amount),
    `${show(gross.amount)} minus ${show(reduction.amount)}`, [gross, reduction]);
  const rate = federalRates(files.federal, draft.taxYear).rate('businessInvestmentLossRate');
  const twenty = sheet.money('20', 'Allowable business investment loss', applyRate(eighteen.amount, rate.rate),
    `${show(eighteen.amount)} times ${rate.rate.text} from line 19`, [eighteen, rate]);
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  t1.money('21699', 'Business investment loss (see Guide T4037) Gross', gross.amount, 'Form T1436, line 16', [gross]);
  return t1.money('21700', 'Business investment loss (see Guide T4037) Allowable deduction', twenty.amount,
    'Form T1436, line 20', [twenty]);
};

// T1A B already includes 21700 via 23400. With a positive claim, G is positive
// exactly when signed net income less the remaining loss-column amounts is negative.
export function checkBusinessInvestmentCarry(draft: Draft) {
  if (!draft.find('T1', '21700')?.amount) return;
  const net = BigInt(draft.get('T1', '23400').amount) - BigInt(draft.get('T1', '23500').amount);
  const other = BigInt(beforeLossClaims(draft)) + BigInt(draft.find('T1', '25300')?.amount ?? ZERO);
  if (net < other) throw new UnsupportedError({
    code: 'BUSINESS_INVESTMENT_LOSS_CARRY', field: 'businessInvestmentLoss.grossLoss', cra: 'Form T1A Part 2',
    message: 'Your allowable business investment loss and other deductions leave a loss to carry to another year. BrightTax cannot calculate the unused amount. Check Part 2 of Form T1A and Guide T4037.',
  });
}
