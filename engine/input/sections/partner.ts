// T1 page 1, Schedule 5 page 2 and SK428 rows 11–13 (25). See docs/partner-2025.md.
import federal from '../../../data/2025/federal.json';
import sk from '../../../data/2025/saskatchewan.json';
import { formatDollars, parseDollars, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';

// Schedule 5 page 4 and SK428 row 14. See docs/other-dependants-2025.md.
const dollars = (amount: string) => formatDollars(parseDollars(amount)).replace(/\.00$/, '');
const caregiverLimit = parseDollars(federal.values.infirmAdultBase.amount);
const infirmBase = formatDollars(caregiverLimit).replace(/\.00$/, '');
const partnerBase = dollars(sk.values.partnerBase.amount);
const eligibleBase = dollars(sk.values.eligibleDependantBase.amount);

export const PARTNER_QUESTIONS = {
  maritalStatus: 'What was your marital status on December 31, 2025? Use the CRA definitions. If unsure, check with the CRA before continuing.',
  statusChangedIn2025: 'Did your status change to separated, divorced or widowed in 2025? Answer yes if your spouse or common-law partner died in 2025. Otherwise answer no if you married, became common-law or got back together by December 31. Also answer no if you were separated all year because of a relationship breakdown and only the divorce became final in 2025. Answer yes if you are unsure.',
  hasDependants: [
    'Do you want to make any of these other dependant claims? Answer yes if unsure. Answer no if none apply.',
    '- An eligible dependant outside your dependent children list who was under 18 at year-end or died in 2025 before turning 18. This could be a grandchild, brother or sister, including someone who qualifies for line 51100.',
    `  - Check this if their net income was below ${eligibleBase} and you supported them while they lived with you in a home you maintained.`,
    '  - At that time you had no spouse or common-law partner, or you lived apart and neither of you supported the other. Leave this out if you or someone in your household already claims another eligible dependant.',
    '  - Leave this out for your or your partner’s child. Use the child disability section for their caregiver amount on line 30500. A child includes someone in your custody and control who depends entirely on you for support.',
    '- A split caregiver amount, infirm dependant amount or disability transfer. Leave out cases where each person claims a different amount in full.',
    '- Any other dependant claim outside the choices here. Leave out the partner, child and adult claims covered here, including transfers and medical expenses.',
  ].join('\n'),
  netIncome: [
    'Enter your spouse’s or common-law partner’s net income from line 23600 for all of 2025.',
    'Use their line 23600 after each of you reports your share from Form T2205 and after any pension split.',
    'Use the whole year even if you married, became common-law or got back together during the year.',
    'If they did not file, use what they would have reported. Include worldwide income if they were temporarily abroad but still resident in Canada.',
    'Enter "0.00" for zero. If unsure, check their return or ask the CRA before continuing.',
  ].join('\n'),
  rdspIncome: 'Enter your partner’s 2025 registered disability savings plan (RDSP) income from line 12500. Leave it in their net income on line 23600 too.',
  rdspRepayment: 'Enter only the RDSP income repayment included on your partner’s 2025 line 23200. Leave either RDSP box blank if none. If unsure, check their return or ask the CRA.',
  claimPartnerAmount: [
    'Do you want to claim the spouse or common-law partner amount?',
    `- Check lines 30300 and 58120 if their net income was below ${partnerBase}.`,
    `- If you qualify for the caregiver amount below, choose yes here too. It can apply below ${infirmBase} even when both partner amounts are zero.`,
    '- If unsure, check the conditions before choosing.',
  ].join('\n'),
  caregiver: [
    'Do you want to claim the Canada caregiver amount for your partner on Schedule 5?',
    `- Their net income must be below ${infirmBase}. Choose yes to the partner amount too.`,
    `- Line 51090 increases line 30300 before subtracting their income. If their income was over ${dollars(federal.values.infirmAdultThreshold.amount)}, we also check line 30425.`,
    '- At some time in 2025 they depended on you solely because of a mental or physical infirmity. They needed your support for a considerable time. A temporary illness or injury does not count.',
    '- Nobody else claims them on line 30400, 30425 or 30450. You cannot split this claim.',
    '- Answer no if you have no claim. If unsure, check with the CRA before choosing.',
  ].join('\n'),
  meetsConditions: [
    'Are both statements true? Answer no if you are unsure or are making no claim.',
    '- At some point in 2025 you supported your spouse or common-law partner by contributing to living expenses or other financial needs.',
    '- They are not claiming the spouse or common-law partner amount for you this year.',
  ].join('\n'),
};

type Partner = {
  readonly rdspIncome?: Cents | null;
  readonly rdspRepayment?: Cents | null;
  readonly netIncome: Cents;
  readonly claimPartnerAmount: boolean;
  readonly caregiver: boolean;
  readonly meetsConditions: boolean;
};
export const statusChangedIn2025: Section<boolean> = {
  none: false,
  read: (reader, raw, path) => typeof raw === 'boolean' ? raw : reader.fail(path, 'Answer yes or no.'),
  reasons: (changed, field) => changed ? [reasonAt(field, {
    code: 'PARTNER_STATUS_CHANGED', cra: 'Schedule 5 page 2, box 55220',
    message: 'This change needs a review of dates and income. A divorce alone after a full year apart because of a relationship breakdown does not require this review.',
  })] : [],
  warnings: () => [], feeds: () => [],
};

// Validation has no supplied rate file. At or above the higher limit both claims are zero.
const limit = parseDollars(sk.values.partnerBase.amount);
// The comparison does not use or display partner net income. Keep a missing amount
// local to this read. Ordinary returns always require the person's own final entry.
export function readComparisonPartner(reader: Reader, raw: unknown, path: string) {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['netIncome', 'claimPartnerAmount', 'meetsConditions', 'caregiver', 'rdspIncome', 'rdspRepayment']);
  if (!obj) return undefined;
  return partner.read(reader, { ...obj, netIncome: '0.00' }, path, false);
}

export const partner: Section<Partner | null> = {
  none: null,
  read: (reader, raw, path) => {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['netIncome', 'claimPartnerAmount', 'meetsConditions', 'caregiver', 'rdspIncome', 'rdspRepayment']);
    if (!obj) return undefined;
    const netIncome = reader.requiredMoney(obj, 'netIncome', path);
    const rdspIncome = reader.optionalMoney(obj, 'rdspIncome', path) ?? null;
    const rdspRepayment = reader.optionalMoney(obj, 'rdspRepayment', path) ?? null;
    const claimPartnerAmount = reader.boolean(obj, 'claimPartnerAmount', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    const caregiver = Object.hasOwn(obj, 'caregiver') ? reader.boolean(obj, 'caregiver', path) : false;
    return caregiver === undefined || netIncome === undefined || claimPartnerAmount === undefined || meetsConditions === undefined
      ? undefined : { netIncome, claimPartnerAmount, meetsConditions, caregiver, rdspIncome, rdspRepayment };
  },
  reasons: (value, path) => value?.claimPartnerAmount && value.netIncome < (value.caregiver ? caregiverLimit : limit) && !value.meetsConditions
    ? [reasonAt(`${path}.meetsConditions`, {
      code: 'PARTNER_CONDITIONS', cra: 'Schedule 5 line 30300 and SK428 line 58120',
      message: 'To claim the partner amount, confirm that you supported your partner and they are not claiming it for you. Otherwise leave the claim out.',
    })] : [],
  warnings: (value, field) => !value ? [] : [
    ...(!value.claimPartnerAmount && value.netIncome < limit ? [{
      field: 'partner.claimPartnerAmount', code: 'PARTNER_AMOUNT_OMITTED',
      message: 'You left out the spouse or common-law partner amount. Check lines 30300 and 58120. If you qualify, you may pay less tax.',
    }] : []),
    ...(value.caregiver && value.netIncome < caregiverLimit ? [{
      field: 'partner.caregiver', code: 'PARTNER_CAREGIVER_PROOF',
      message: 'Unless the CRA has approved Form T2201 for the period, it may ask for a signed statement from a medical practitioner showing when your partner’s infirmity began and how long it is expected to last.',
    }] : []),
    { field, code: 'PARTNER_TRANSFERS_OMITTED',
      message: 'Check Schedule 2 and Schedule SK(S2). If your spouse or common-law partner can reduce their tax to zero without using all their credits, you may be able to claim some unused amounts. This estimate leaves them out.' },
    { field, code: 'PENSION_SPLIT_OMITTED',
      message: 'You and your spouse or common-law partner may be able to jointly elect to split eligible pension income on Form T1032. This estimate leaves that choice out.' },
    { field, code: 'PARTNER_DIVIDENDS_OMITTED',
      message: 'If your partner’s taxable Canadian dividends reduce your spouse or common-law partner amount, reporting all of those dividends on your return may reduce your tax. Check line 12000. This estimate leaves that choice out.' },
    { field, code: 'PARTNER_RC210',
      message: 'If either of you received an RC210, check Schedule 6, Step 4. The person claiming the basic benefit reports both box 10 totals. If neither claims it, one of you must report both. Each reports their own box 11.' },
  ],
  feeds: () => [],
};

export function checkPartner(reader: Reader, input: TaxInput) {
  if (input.taxYear !== 2025) return;
  if (!input.statusChangedIn2025 && input.homeSales.some(s => s.spouseTransfer?.kind === 'death' && s.spouseTransfer.yearTransferred === input.taxYear)) {
    reader.fail('statusChangedIn2025', 'Answer yes to the change in status if your spouse or common-law partner died in 2025. Otherwise check the year of death on the home sale.');
  }
  if (input.partner?.caregiver && !input.partner.claimPartnerAmount) {
    reader.fail('partner.caregiver', 'Choose the partner amount too so Schedule 5 can work out the caregiver amount.');
  }
  const coupled = input.maritalStatus === 'married' || input.maritalStatus === 'commonLaw';
  if (coupled !== (input.partner !== null)) reader.fail('partner', coupled
    ? 'Enter your spouse or common-law partner’s details, even if you make no claim.'
    : 'Leave partner details blank unless married or living common-law.');
}
