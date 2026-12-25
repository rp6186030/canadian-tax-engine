// T1436 (2025) pages 1–2, T4037 chapter 5 and CRA Folio S4-F8-C1. See docs/business-investment-loss-2025.md.
import federal from '../../../data/2025/federal.json';
import { minCents, subtract, type Cents } from '../../money';
import { reasonAt, type Section } from '../section';

const assetShare = federal.values.smallBusinessAssetShare.rate;
const lookback = federal.values.businessInvestmentLookbackMonths.multiplier;
const restart = federal.values.businessInvestmentRestartMonths.multiplier;

export const BUSINESS_INVESTMENT_LOSS_QUESTIONS = {
  grossLoss: [
    'What is your total business investment loss for 2025 on Form T1436, line 16?',
    '- Leave this section blank if you have no loss. Use Canadian dollars.',
    '- For each share or debt, subtract the adjusted cost base and selling expenses from the proceeds. Use zero proceeds for a subsection 50(1) election.',
    '- Add the losses as positive amounts. Enter the full total before the reduction or inclusion rate. Do not enter these transactions again on Schedule 3.',
    '- If unsure, check Guide T4037, chapter 5, and answer no to the conditions question.',
  ].join('\n'),
  priorDeductions: [
    'What is on line 7 of the 2025 Form T1436 worksheet for line 21700?',
    '- Enter 0.00 if you never claimed a capital gains deduction.',
    '- Otherwise, apply the factors on lines 1 to 6 before adding them. Simply adding your old deductions gives the wrong total.',
    '- If unsure, check your earlier returns and the worksheet with the CRA.',
  ].join('\n'),
  priorReductions: [
    'What is on line 14 of the same worksheet?',
    '- Add the earlier business investment loss reductions on lines 8 to 13. Enter 0.00 if none.',
    '- If unsure, check your earlier Schedule 3 forms with the CRA.',
  ].join('\n'),
  election: [
    'Are you making a subsection 50(1) election for any of these losses?',
    '- Answer yes if you will file a signed letter to treat a debt or share as sold for zero at year-end and bought back immediately afterwards for zero.',
    '- Answer no for actual sales alone. If unsure, answer no here and no to the conditions question.',
  ].join('\n'),
  meetsConditions: [
    'Does every loss meet the conditions below that apply to it? Answer no if unsure.',
    '- You had a capital loss on shares of a small business corporation or a debt it owed you. Leave out investments in registered accounts. Answer no for a denied loss, such as a superficial loss.',
    `- The company qualified at the time of disposal or at some point in the previous ${lookback} months. It was a Canadian-controlled private corporation.`,
    `- At least ${assetShare} of its assets by fair market value qualified. Count assets used mainly in an active business run primarily in Canada by the company or a related corporation. Also count shares or debts of connected small business corporations.`,
    '- For a debt, you acquired it to earn taxable income from a business or property, or as payment for capital property sold at arm’s length. Potential dividend income can count.',
    '- For an actual sale or transfer in 2025, you dealt at arm’s length with the buyer. You were unrelated and acted independently, each in your own interest.',
    '- For a loss without an actual disposal, you answered yes to the election question. You did not get the share or debt for selling personal-use property.',
    '- For an elected debt, it was still owed to you at year-end. You can show the entire unpaid balance became uncollectible in 2025.',
    '- For an elected share, you owned it at year-end and one of these applies.',
    '  1. The company went bankrupt in 2025.',
    '  2. It was insolvent and a winding-up order was made in 2025 under the Winding-up and Restructuring Act.',
    '  3. At year-end it was insolvent, the share was worthless and neither it nor a company it controlled was doing business. You reasonably expected it to be dissolved or wound up without starting business again.',
    '- Answer no if the loss needs another adjustment beyond the one for past capital gains deductions. Check old or replacement shares and guarantees with the CRA if unsure.',
  ].join('\n'),
};

export type BusinessInvestmentLoss = {
  readonly grossLoss: Cents;
  readonly priorDeductions: Cents;
  readonly priorReductions: Cents;
  readonly election: boolean;
  readonly meetsConditions: boolean;
};

// T1436 rows 15 and 17 also determine the capital loss in the income overflow check.
export function businessLossReduction(loss: BusinessInvestmentLoss) {
  const remaining = subtract(loss.priorDeductions, loss.priorReductions);
  return { remaining, reduction: minCents(remaining, loss.grossLoss) };
}

export const businessInvestmentLoss: Section<BusinessInvestmentLoss | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === undefined || raw === null) return null;
    const obj = reader.object(raw, path, Object.keys(BUSINESS_INVESTMENT_LOSS_QUESTIONS));
    if (!obj) return undefined;
    const grossLoss = reader.requiredMoney(obj, 'grossLoss', path);
    const priorDeductions = reader.requiredMoney(obj, 'priorDeductions', path);
    const priorReductions = reader.requiredMoney(obj, 'priorReductions', path);
    const election = reader.boolean(obj, 'election', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (grossLoss === undefined || priorDeductions === undefined || priorReductions === undefined
      || election === undefined || meetsConditions === undefined) return undefined;
    if (!otherYear && priorReductions > priorDeductions) return reader.fail(path + '.priorReductions',
      'Line 14 cannot exceed line 7 of Form T1436. Check both totals. Enter zero for both if you never claimed a capital gains deduction.');
    return grossLoss ? { grossLoss, priorDeductions, priorReductions, election, meetsConditions } : null;
  },
  reasons: (loss, path) => loss && !loss.meetsConditions ? [reasonAt(path + '.meetsConditions', {
    code: 'BUSINESS_INVESTMENT_LOSS_CONDITIONS', cra: 'Guide T4037, chapter 5',
    message: 'BrightTax needs confirmation that each loss qualifies. Check the company, the sale or election and any special adjustments with the CRA. See Guide T4037 under Allowable business investment loss at https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html',
  })] : [],
  warnings(loss, field) {
    if (!loss) return [];
    const notes = [{ code: 'BUSINESS_INVESTMENT_LOSS_NOTE', field,
      message: 'Keep Form T1436 for your records. Attach a note to your return for each loss. Give the company name, number and class of shares or type of debt, any insolvency, bankruptcy or wind-up date, acquisition date, proceeds, adjusted cost base, selling expenses and loss amount.',
    }];
    if (loss.election) notes.push({ code: 'BUSINESS_INVESTMENT_LOSS_ELECTION', field,
      message: `Attach a signed letter asking for subsection 50(1) of the Income Tax Act to apply. For a worthless share in an insolvent company that stopped doing business, check whether it or a company it controls starts any business within ${restart} months after 2025. If you or someone you do not deal with at arm’s length owns the share then, the owner may have to report a capital gain that year.`,
    });
    if (loss.grossLoss > businessLossReduction(loss).reduction) notes.push({
      code: 'BUSINESS_INVESTMENT_LOSS_DEDUCTION', field,
      message: 'Your allowable business investment loss reduces the capital gains deduction you can claim for 2025 and later years. Keep a record of line 21700.',
    });
    return notes;
  },
  feeds: () => [],
};
