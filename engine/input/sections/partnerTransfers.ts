// Schedule 2 and Schedule SK(S2) (25). See docs/partner-transfers-2025.md.
import federal from '../../../data/2025/federal.json';
import sk from '../../../data/2025/saskatchewan.json';
import { parseDollars, ZERO, type Cents } from '../../money';
import type { Reader } from '../reader';
import type { Section } from '../section';
import type { TaxInput } from '../types';

export const PARTNER_TRANSFER_QUESTIONS = {
  claim: [
    'Do you want to claim unused credits from the person who was your spouse or common-law partner on December 31, 2025?',
    '- Use only amounts they qualify for on their 2025 return. If they do not file, use what they would enter on their return, schedules and worksheets.',
    '- If you split pension income, copy all amounts from your partner’s return after the split. Check taxable income on line 26000, the pension amount on line 31400, row 96 and both age amounts.',
    '- For Saskatchewan, check that you are eligible for the equivalent federal amounts. The two schedules can give different results, including zero on just one.',
    '- Enter 0.00 for a blank or zero line. If unsure, choose no for now and check both schedules before filing.',
  ].join('\n'),
  taxableIncome: 'What is your partner’s taxable income on line 26000?',
  federal: {
    childCaregiver: 'What is your partner’s full caregiver amount for children on line 30500? List those children and do not claim the caregiver amount for them yourself. Enter 0.00 for a blank line. If unsure, check Schedule 5 and both returns.',
    ageAmount: 'What is their age amount on line 30100?',
    pensionIncomeAmount: 'What is their pension income amount on line 31400?',
    disabilityAmount: 'What is their disability amount for themselves on line 31600?',
    tuitionTransferred: [
      'How much 2025 federal tuition did your partner designate to you on their T2202, TL11A or TL11C?',
      '- Enter only current-year tuition, up to line 23 of their Schedule 11. Never include tuition carried forward.',
      '- Enter 0.00 if none or if you are unsure.',
    ].join('\n'),
    basicPersonalAmount: 'What is their basic personal amount on line 30000?',
    line96: 'What is their total on row 96 of the federal return?',
    tuitionUsed: 'What is their tuition amount on line 32300? Include any prior-year amount they used.',
  },
  saskatchewan: {
    dependentChildren: 'What amount did your partner enter on SK428 line 58210? Copy the full amount before any transfer. List those children with no claim of your own. Enter 0.00 for a blank line. If unsure, check their SK428 first.',
    ageAmount: 'What is their age amount on SK428 line 58080?',
    seniorSupplementary: 'What is their senior supplementary amount on SK428 line 58220?',
    pensionIncomeAmount: 'What is their pension income amount on SK428 line 58360?',
    disabilityAmount: 'What is their disability amount for themselves on SK428 line 58440?',
    basicPersonalAmount: 'What is their basic personal amount on SK428 line 58040?',
    line31: 'What is their total on SK428 row 31?',
    tuitionUsed: 'What is their unused tuition and education amount claimed on SK428 line 58560?',
  },
};

type Amounts<T> = { readonly [K in keyof T]: K extends 'dependentChildren' ? Cents | null : Cents };
type Transfers = {
  readonly taxableIncome: Cents;
  readonly federal: Amounts<typeof PARTNER_TRANSFER_QUESTIONS.federal>;
  readonly saskatchewan: Amounts<typeof PARTNER_TRANSFER_QUESTIONS.saskatchewan>;
};

function readAmounts<T extends Record<string, string>>(reader: Reader, raw: unknown, path: string, questions: T) {
  const keys = Object.keys(questions);
  const obj = reader.object(raw, path, keys);
  if (!obj) return undefined;
  // Older transfers without children had no row 1 entry. Check this omission against the list below.
  const entries = keys.map(key => {
    if (!Object.hasOwn(obj, key)) {
      if (key === 'dependentChildren') return [key, null] as const;
      if (key === 'childCaregiver') return [key, ZERO] as const;
    }
    return [key, reader.requiredMoney(obj, key, path)] as const;
  });
  if (entries.some(([, amount]) => amount === undefined)) return undefined;
  return Object.fromEntries(entries) as Amounts<T>;
}

export const partnerTransfers: Section<Transfers | null> = {
  none: null,
  read: (reader, raw, path) => {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['taxableIncome', 'federal', 'saskatchewan']);
    if (!obj) return undefined;
    const taxableIncome = reader.requiredMoney(obj, 'taxableIncome', path);
    const f = readAmounts(reader, reader.get(obj, 'federal'), path + '.federal', PARTNER_TRANSFER_QUESTIONS.federal);
    const s = readAmounts(reader, reader.get(obj, 'saskatchewan'), path + '.saskatchewan', PARTNER_TRANSFER_QUESTIONS.saskatchewan);
    if (taxableIncome === undefined || !f || !s) return undefined;
    if (taxableIncome === ZERO && !Object.values(f).some(Boolean) && !Object.values(s).some(Boolean)) return null;
    return { taxableIncome, federal: f, saskatchewan: s };
  },
  reasons: () => [],
  warnings: (value, field) => !value ? [] : [{
    code: 'PARTNER_TRANSFERS_CHECK', field,
    message: 'Check both schedules for unused credits, including any 2025 tuition designated to you. Transfers can only reduce your tax to zero. If you cannot use all the tuition, your partner may be able to transfer less and carry the rest forward.',
  }],
  feeds: () => [],
};

export function checkPartnerTransfers(reader: Reader, input: TaxInput) {
  const claim = input.partnerTransfers;
  if (!claim || input.taxYear !== 2025) return;
  if (!input.partner) return reader.fail('partnerTransfers', 'Only claim a transfer if you had a spouse or common-law partner on December 31, 2025.');
  if (claim.taxableIncome > input.partner.netIncome) {
    reader.fail('partnerTransfers.taxableIncome', 'Your partner’s taxable income cannot exceed their net income. Check lines 26000 and 23600.');
  }

  const caregiver = claim.federal.childCaregiver;
  if (caregiver) {
    const perChild = parseDollars(federal.values.childCaregiver.amount);
    const available = input.dependentChildren.filter(child => !child.disability?.caregiverAmount).length;
    if (caregiver % perChild !== 0 || caregiver > available * perChild) {
      reader.fail('partnerTransfers.federal.childCaregiver', 'Copy the full amount on line 30500. Count only whole child amounts. List those children and do not claim the caregiver amount for them yourself.');
    }
  }

  const children = claim.saskatchewan.dependentChildren;
  const field = 'partnerTransfers.saskatchewan.dependentChildren';
  if (children === null && input.dependentChildren.length) {
    reader.fail(field, 'Enter your partner’s SK428 line 58210. Enter 0.00 if blank.');
  } else if (children) {
    const perChild = parseDollars(sk.values.dependentChildAmount.amount);
    if (children % perChild !== 0) {
      reader.fail(field, 'Copy the full amount on line 58210. It must be a whole number of child amounts.');
    } else if (input.dependentChildren.some(child => child.claim === 'childAmount')) {
      reader.fail(field, 'Only one partner can claim line 58210. Check both returns.');
    } else if (children > input.dependentChildren.length * perChild) {
      reader.fail(field, 'List each child included in your partner’s line 58210 and check the number on line 58209.');
    }
  }

  // A minor can qualify for the disability supplement. An age or senior amount rules it out.
  const senior = claim.federal.ageAmount || claim.saskatchewan.ageAmount || claim.saskatchewan.seniorSupplementary;
  for (const region of ['federal', 'saskatchewan'] as const) {
    const values = region === 'federal' ? federal.values : sk.values;
    const amounts = claim[region];
    const limit = (key: string, amount: Cents, maximum: { amount: string }) => {
      if (amount > parseDollars(maximum.amount)) reader.fail(`partnerTransfers.${region}.${key}`,
        'This is above the maximum for this credit. Check the amount on your partner’s return.');
    };
    limit('ageAmount', amounts.ageAmount, values.ageMaximum);
    limit('pensionIncomeAmount', amounts.pensionIncomeAmount, values.pensionIncomeMaximum);
    limit('disabilityAmount', amounts.disabilityAmount, senior ? values.disabilityAmount : values.partnerDisabilityMaximum);
    if (region === 'federal') {
      limit('basicPersonalAmount', amounts.basicPersonalAmount, federal.values.federalBasicPersonalAmountMax);
      // 32300 includes carryforwards. Only Schedule 11 row 16 reduces the row 21 ceiling.
      limit('tuitionTransferred', claim.federal.tuitionTransferred, federal.values.tuitionTransferMaximum);
    } else {
      limit('basicPersonalAmount', amounts.basicPersonalAmount, sk.values.basicPersonalAmount);
      limit('seniorSupplementary', claim.saskatchewan.seniorSupplementary, sk.values.seniorSupplement);
    }
  }
}
