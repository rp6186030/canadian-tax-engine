// 2025 T4A(OAS), T4A(P) and Schedule 8 pp. 2–6 and CPT30 p. 2. Sources and scope in docs/seniors-2025.md.
import { hasPartnershipBusiness } from './t5013';
import { ADULT_AGE } from './t4';
import federal from '../../../data/2025/federal.json';
import { ZERO, type Cents } from '../../money';
import type { Obj, Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput, UnsupportedReason } from '../types';

const year = ({ date }: { date: string }) => Number(date.slice(0, 4));
export const seniorBirthYear = year(federal.values.seniorLatestBirthDate);
export const turningSeventy = year(federal.values.cppTurningSeventy);
const retirementBirthYear = year(federal.values.cppRetirementLatestBirthDate);
export const turningSeventyOne = year(federal.values.rrspLastContributionBirthYear);

const oas = ['box18', 'box20', 'box21', 'box22', 'box23'] as const;
const cpp = ['box14', 'box15', 'box16', 'box18', 'box19', 'box20', 'box22'] as const;
type Slip<K extends string> = Readonly<Record<K, Cents | null>>;

function readAmounts<K extends string>(reader: Reader, obj: Obj, path: string, keys: readonly K[], signed: readonly K[] = [], optional: readonly K[] = []) {
  return Object.fromEntries(keys.map(key => {
    const amount = optional.includes(key) ? reader.optionalMoney(obj, key, path) : reader.money(obj, key, path, signed.includes(key));
    return [key, amount ?? null];
  })) as Slip<K>;
}

export const t4aOas: Section<Slip<typeof oas[number]> | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, oas);
    return obj && readAmounts(reader, obj, path, oas, ['box18', 'box21'], ['box23']);
  },
  reasons: (slip, path) => (slip?.box18 ?? ZERO) < ZERO ? [reasonAt(path + '.box18', {
    code: 'NEGATIVE_OAS', cra: 'T1 line 11300',
    message: 'BrightTax cannot handle a negative taxable pension in T4A(OAS) box 18. Check the slip with Service Canada.',
  })] : [],
  warnings: () => [],
  feeds: slip => !slip ? [] : [
    ...(slip.box18 === null ? [] : [{ line: '11300' as const, amount: slip.box18, input: 't4aOas.box18' }]),
    ...(slip.box20 === null ? [] : [{ line: '23200' as const, amount: slip.box20, input: 't4aOas.box20' }]),
    ...(slip.box22 === null ? [] : [{ line: '43700' as const, amount: slip.box22, input: 't4aOas.box22' }]),
    // The residence check limits estimates to Saskatchewan residents all year.
    ...(slip.box23 === null ? [] : [{ line: '43700' as const, amount: slip.box23, input: 't4aOas.box23' }]),
  ],
};

type CppSlip = Slip<typeof cpp[number]> & { readonly box21?: number };
export const t4aP: Section<CppSlip | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, [...cpp, 'box21']);
    if (!obj) return undefined;
    const amounts = readAmounts(reader, obj, path, cpp);
    if (!Object.hasOwn(obj, 'box21') || obj.box21 === null) return amounts;
    const box21 = reader.integer(obj, 'box21', 1, 12, 'Enter the number of months from 1 to 12 shown in T4A(P) box 21.', path);
    if (box21 === undefined) return undefined;
    if (!amounts.box16) return reader.fail(path + '.box21', 'Only enter disability months with a disability benefit in T4A(P) box 16.');
    return { ...amounts, box21 };
  },
  reasons: (slip, path) => slip?.box18 ? [reasonAt(path + '.box18', {
    code: 'CPP_DEATH', cra: 'T4A(P) box 18',
    message: 'A CPP death benefit needs an estate or beneficiary review. BrightTax cannot decide who reports it.',
  })] : [],
  warnings: () => [],
  feeds: slip => !slip || slip.box22 === null ? [] : [{ line: '43700', amount: slip.box22, input: 't4aP.box22' }],
};

const choices = ['none', 'electedBefore2025', 'electedIn2025', 'revokedIn2025'] as const;
type Election = {
  readonly status: typeof choices[number];
  readonly receivedRetirementPensionAllYear: boolean;
  readonly month: number | null;
};

export const SELF_CPP_MONTH_HELP = 'BrightTax cannot use a separate self-employment election or revocation month on Schedule 8 line 50372 or 50374. Complete Schedule 8 by hand or ask the CRA for help.';

export const CPP_ELECTION_QUESTION = [
  'Did you receive a CPP retirement pension all year? Check T4A(P) box 23. If you are unsure, answer yes to the question about missing CPP details.',
  '- Choose none if you had no election to stop CPP contributions.',
  '- Choose electedBefore2025 if an earlier election stayed in effect.',
  '- If you started a job after electing on self-employment income alone, you needed Form CPT30 to keep that election in effect.',
  '- Choose electedIn2025 if you used Form CPT30 to stop in 2025.',
  '- Choose revokedIn2025 if you used Form CPT30 to withdraw an earlier election in 2025.',
  '- For a change on Form CPT30, enter the month you gave it to your employer. Otherwise leave the month blank.',
  '- For a change on Schedule 8 line 50372 or 50374, leave the election entry blank and answer yes to the question about missing CPP details.',
  '- If you are unsure about the election or month, answer yes to the question about missing CPP details.',
].join('\n');

export const cppElection: Section<Election | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['status', 'month', 'receivedRetirementPensionAllYear']);
    if (!obj) return undefined;
    const status = reader.choice(obj, 'status', path, choices);
    const receivedRetirementPensionAllYear = reader.boolean(obj, 'receivedRetirementPensionAllYear', path);
    const change = status === 'electedIn2025' || status === 'revokedIn2025';
    const month = change ? reader.integer(obj, 'month', 1, 12, 'Enter the month from 1 to 12.', path) : null;
    if (!change && reader.get(obj, 'month') !== null) reader.fail(path + '.month', 'Use a blank month unless you changed your election in 2025.');
    if (!status || receivedRetirementPensionAllYear === undefined || month === undefined) return undefined;
    return { status, receivedRetirementPensionAllYear, month };
  },
  reasons: () => [], warnings: () => [], feeds: () => [],
};

export const hasPay = (input: TaxInput) => input.t4Slips.some(s => s.box14 || s.box26);

// Schedule 8 Part 3 lines 1–7: an explicit zero in box 26 overrides pay in box 14.
// With no pensionable earnings, or zero months under (g), prorating E cannot affect line 7.
export const exemptionMatters = (input: TaxInput) => input.birthYear >= turningSeventy
  && input.t4Slips.some(slip => (slip.box26 ?? slip.box14) > ZERO);

export const canElectCpp = ({ t4aP, birthYear }: TaxInput) =>
  !!t4aP?.box14 && birthYear <= seniorBirthYear && birthYear >= turningSeventy;

const hasBusiness = (input: TaxInput) => !!input.selfEmployment || !!input.farming || hasPartnershipBusiness(input);

// CPT30 p. 2 and Schedule 8 p. 4. A blank 26 uses 14, even with an exemption
// mark. Any deduction could require a refund. Never infer an election from a zero.
function electionOptional(input: TaxInput): boolean {
  return !hasBusiness(input) && input.t4Slips.every(s => s.box26 === ZERO && s.box16 === ZERO && s.box16A === ZERO);
}

// Page visibility uses the parsed slip amounts. Business-only cases still wait
// for net income before the engine decides whether missing details matter.
export function needsCppElection(input: TaxInput): boolean {
  return canElectCpp(input) && !input.t4aP?.box16
    && (hasPay(input) || hasBusiness(input)) && !electionOptional(input);
}

// Only this missing election permits omitting Part 2 on an employment return.
export function omittedEmploymentElection(input: TaxInput): boolean {
  return !input.cppElection && canElectCpp(input) && hasPay(input) && electionOptional(input)
    && !input.t4aP?.box16 && !input.questions.cppDisabilityPension;
}

export function checkPensions(reader: Reader, input: TaxInput): void {
  if (input.taxYear !== 2025) return;
  const { birthYear, birthMonth, cppElection: election, t4aP: p, t4aOas: o, questions: q } = input;
  if ((o?.box18 ?? ZERO) > ZERO && birthYear > seniorBirthYear) {
    reader.fail('t4aOas.box18', 'An OAS pension cannot start before age 65. Check the birth year and box 18.');
  }
  if (p?.box14 && birthYear > retirementBirthYear) {
    reader.fail('t4aP.box14', 'A CPP retirement pension cannot start before age 60. Check the birth year and box 14.');
  }
  // Box 20 can include recoveries and arrears. Do not reconstruct it by adding detail boxes.
  if (p && p.box20 === null && (p.box14 || p.box15 || p.box16 || p.box19)) {
    reader.fail('t4aP.box20', 'Enter the taxable CPP benefits from box 20. Check the slip if it is blank.');
  }
  if (!election) {
    // With only a business, wait for T1 row 27. A loss does not need election details.
    if (hasPay(input) && needsCppElection(input) && !(q.cppPensionStarted && (exemptionMatters(input) || hasBusiness(input)))
      && !q.cppBenefits && !q.cpt30ElectionOrRevocation && !q.cppDisabilityPension) {
      reader.fail('cppElection', 'Enter the CPP retirement and election details. Choose none if you made no election.');
    }
    return;
  }
  if (!canElectCpp(input) || (!hasPay(input) && !hasBusiness(input))) {
    reader.fail('cppElection', 'Only enter CPP election details with employment or self-employment income, a CPP retirement pension and time aged 65 to 69 in 2025.');
  }
  if (birthYear === seniorBirthYear && (election.status === 'electedBefore2025' || election.status === 'revokedIn2025')) {
    reader.fail('cppElection.status', 'You could not have made an earlier election before turning 65.');
  }
  if (election.month && ((birthYear === seniorBirthYear && election.month < birthMonth)
    || (birthYear === turningSeventy && election.month > birthMonth))) {
    reader.fail('cppElection.month', 'Check the month. You must have been at least 65 and under 70 when you gave your employer Form CPT30.');
  }
}

const disabilityRule = 'Schedule 8 Part 2, condition (b)';
export const MISSING_DISABILITY_SLIP = {
  code: 'CPP_QPP_DISABILITY', cra: disabilityRule,
  message: 'Enter your T4A(P) slip, including boxes 16, 20 and 21. Box 21 shows the months excluded because of disability. BrightTax cannot calculate this for a QPP disability pension or without the slip.',
};
const missingDisabilityMonths = () => reasonAt('t4aP.box16', {
  code: 'CPP_QPP_DISABILITY', cra: disabilityRule,
  message: 'Check box 21 of your T4A(P) slip. BrightTax needs the number of months excluded because of disability to calculate your CPP contributions.',
});

// Box 21 gives a count, not a calendar. Do not subtract it from a shortened
// contribution period or assume a post-retirement benefit is a disability pension.
function disabilityReason(input: TaxInput): UnsupportedReason | undefined {
  const { t4aP: slip, birthYear, birthMonth } = input;
  if (!slip?.box16) return;
  if (input.taxYear - birthYear <= ADULT_AGE) return reasonAt('t4aP.box16', {
    code: 'CPP_QPP_DISABILITY', cra: disabilityRule,
    message: 'BrightTax cannot calculate CPP for someone aged 18 or younger at the end of 2025 who received a CPP disability pension.',
  });
  if (slip.box14) {
    return reasonAt('t4aP.box14', {
      // Keep the existing missing-count code, but entering a count cannot
      // resolve both benefits. Explain the overlap on the first attempt.
      code: slip.box21 ? 'CPP_DISABILITY_RETIREMENT' : 'CPP_QPP_DISABILITY', cra: disabilityRule,
      message: 'BrightTax cannot tell which months to use when your T4A(P) shows both retirement and disability benefits. Check Schedule 8 and your Service Canada records.',
    });
  }
  if (birthYear < seniorBirthYear || (birthYear === seniorBirthYear && slip.box21 && slip.box21 > birthMonth)) {
    return reasonAt('t4aP.box16', {
      code: 'CPP_DISABILITY_AGE', cra: disabilityRule,
      message: 'Check your birth date and T4A(P) boxes 16 and 21. A CPP disability pension changes to a retirement pension after you turn 65.',
    });
  }
  if (birthYear === seniorBirthYear && birthMonth < 12 && slip.box21 === birthMonth) {
    return reasonAt('t4aP.box21', STARTED_PENSION);
  }
  if (!slip.box21 && (!hasPay(input) || exemptionMatters(input))) return missingDisabilityMonths();
}

// Even an entered count can overlap another condition. Part 2(g) alone
// settles the count for someone 70 or older throughout the year.
export const unknownDisabilityMonths = (input: TaxInput) => input.birthYear >= turningSeventy
  && !!input.t4aP?.box16 && (!input.t4aP.box21 || !!disabilityReason(input));

export function pensionReasons(input: TaxInput): UnsupportedReason[] {
  const { birthYear, t4aP, rrsp, cppElection } = input;
  const reasons: UnsupportedReason[] = [];
  // Without pay, wait for net earnings. Part 4 can give zero for every month count.
  const disability = hasPay(input) ? disabilityReason(input) : undefined;
  if (disability) reasons.push(disability);
  // A retirement benefit in the first eligible year proves a start even if the question was missed.
  const firstYear = birthYear === retirementBirthYear && !!t4aP?.box14;
  if (exemptionMatters(input) && !input.questions.cppPensionStarted
    && (firstYear || (cppElection && !cppElection.receivedRetirementPensionAllYear))) {
    reasons.push(reasonAt(firstYear ? 't4aP.box14' : 'cppElection.receivedRetirementPensionAllYear', STARTED_PENSION));
  }
  if (birthYear <= turningSeventyOne) {
    // Schedule 7 Part A includes contributions to a partner’s RRSP or SPP.
    // Check the plan holder’s age in partnerPlanContributions. Only own
    // contributions can be designated in Part B, regardless of marital status.
    const afterLimit = rrsp?.contributionsJan1ToMar2of2026 || (birthYear < turningSeventyOne && rrsp?.contributionsMar4ToDec31of2025);
    const own = birthYear === turningSeventyOne ? rrsp?.contributionsMar4ToDec31of2025 ?? ZERO : ZERO;
    const repayments = input.rrspRepayments;
    const designated = BigInt(repayments?.hbpDesignated ?? ZERO) + BigInt(repayments?.llpDesignated ?? ZERO);
    if (afterLimit && (!input.partner || designated > BigInt(own))) {
      reasons.push(reasonAt('rrsp', {
        code: 'RRSP_AFTER_71', cra: 'Schedule 7 lines 2 and 3',
        message: 'You cannot contribute to your own RRSP, PRPP or SPP after the year you turn 71. Check the contribution dates.',
      }));
    }
  }
  return reasons;
}

// Part 4 note 1 prorates profit and the basic exemption together. A new
// retirement pension is different: CRA may adjust the exemption separately.
export function selfCppReason(input: TaxInput, net: Cents): UnsupportedReason | undefined {
  const { birthYear, t4aP, questions, cppElection } = input;
  if (birthYear < turningSeventy) return; // Part 2(g) fixes the count at zero.
  const pay = hasPay(input);
  if (net <= ZERO && pay && !t4aP?.box16) return; // Part 5 returns to Part 3, checked at entry.
  if (net > ZERO) {
    if (questions.cppPensionStarted) return reasonAt('questions.cppPensionStarted', STARTED_PENSION);
    if (birthYear === retirementBirthYear && t4aP?.box14) return reasonAt('t4aP.box14', STARTED_PENSION);
    // A conversion after the 65th birthday can change E separately, even
    // when the retirement-start question was missed. December rolls into 2026.
    if (birthYear === seniorBirthYear && input.birthMonth < 12 && t4aP?.box14 && t4aP.box16) {
      return reasonAt('t4aP.box14', STARTED_PENSION);
    }
    if (cppElection && !cppElection.receivedRetirementPensionAllYear) {
      return reasonAt('cppElection.receivedRetirementPensionAllYear', STARTED_PENSION);
    }
  }
  if (!pay && cppElection?.month) return reasonAt('cppElection.month', {
    code: 'SELF_CPP_MONTH', cra: 'Schedule 8 Part 1, lines 50372 and 50374',
    message: 'The month field is for Form CPT30 given to an employer. ' + SELF_CPP_MONTH_HELP,
  });
  if (t4aP?.box16) return disabilityReason(input) ?? (t4aP.box21 ? undefined : missingDisabilityMonths());
  if (questions.cppDisabilityPension) {
    return reasonAt('questions.cppDisabilityPension', MISSING_DISABILITY_SLIP);
  }
  if (birthYear <= seniorBirthYear && t4aP?.box14 && !cppElection) {
    return reasonAt('cppElection', {
      code: 'SELF_CPP_ELECTION', cra: 'Schedule 8 Parts 1 and 2',
      message: 'Confirm whether a CPP election applies to your self-employment income. Choose none if you made no election. ' + SELF_CPP_MONTH_HELP,
    });
  }
}

export const STARTED_PENSION = {
  code: 'CPP_PENSION_STARTED', cra: 'Schedule 8 Part 2, note below the table',
  message: 'The CRA may prorate your basic CPP exemption when you start a retirement pension. BrightTax cannot determine the exemption for your employment or self-employment income.',
};
