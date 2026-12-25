// Schedule 15 E (25), Steps 1–4. See docs/fhsa-withdrawals-2025.md.
import federal2025 from '../../../data/2025/federal.json';
import { add, formatDollars, minCents, parseDollars, subtract, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { readWithdrawals, withdrawalFeeds, withdrawalReasons, type Withdrawals } from './t4fhsa';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type FhsaStatement = {
  readonly variableB2024: Cents;
  readonly carryforward2025: Cents;
  readonly annualLimitsPriorYears: Cents;
  readonly deductionsPriorYears: Cents;
  readonly unusedContributions: Cents;
  readonly contributions2024: Cents | null;
  readonly contributionsBeforeFirstQualifying2024: Cents | null;
  readonly participationRoom2025: Cents | null;
};
export type FhsaInput = {
  readonly openedFirstIn2025: boolean;
  readonly contributions2025: Cents;
  readonly withdrawals: Withdrawals | null;
  readonly statement: FhsaStatement | null;
  readonly amountToDeduct: Cents | null;
};

// Input checks have no supplied rate file. Read the same 2025 data as the calculation.
const annual = parseDollars(federal2025.values.fhsaAnnualAmount.amount);
const lifetime = parseDollars(federal2025.values.fhsaLifetimeLimit.amount);
const dollars = (amount: Cents) => formatDollars(amount).replace(/\.00$/, '');
const carryforwardMax = parseDollars(federal2025.values.fhsaCarryforwardMaximum.amount);
const priorMax = parseDollars(federal2025.values.fhsaPriorAnnualLimitsMaximum.amount);
const earliestBirthYear = Number(federal2025.values.fhsaEarliestBirthDate.date.slice(0, 4));
const latestBirthYear = Number(federal2025.values.fhsaLatestBirthDate.date.slice(0, 4));

export const FHSA_ENTRY_QUESTIONS = {
  openedFirstIn2025: 'Did you open your first FHSA in 2025? Answer yes even if you made no contribution. This records the tick in Schedule 15 box 68930.',
  contributions2025: 'Enter the total in box 18 of all your 2025 T4FHSA slips. Include only your own contributions made from January 1 to December 31, 2025. Do not include contributions made in 2026. Enter "0.00" if there were none.',
  statement: 'Leave the statement blank if you opened your first FHSA in 2025. You can also skip it for withdrawals alone if you made no 2025 contributions and have no unused contributions. Otherwise use your latest 2025 FHSA participation room statement for Schedule 15 lines 4, 15, 42, 44 and 52. If unsure, answer yes to the FHSA activity question.',
  amountToDeduct: 'How much do you want to deduct for 2025? Leave this blank to deduct the most allowed. Enter "0.00" to carry all available contributions forward. Your choice cannot exceed either Schedule 15 row 51 or row 56.',
} as const;

export const FHSA_WITHDRAWAL_QUESTIONS = {
  slips: [
    'Did you make any FHSA withdrawals in 2025 or earlier, or have amounts in boxes 20 to 38 of a 2025 T4FHSA?',
    '- If yes, copy boxes 20 to 38 from each 2025 slip separately. Skip blank boxes. Enter box 18 only in your contributions total.',
    '- Use box 20 for qualifying withdrawals and box 22 for taxable withdrawals. Copy any tax deducted from box 30.',
    '- Enter box 26 only for your own FHSA. Copy box 28 as income unless it is in brackets. Use a minus sign for an amount in brackets.',
    '- If you have no 2025 slips, leave the slip list empty. If unsure, answer yes to the FHSA activity question.',
  ].join('\n'),
  firstQualifyingIn2024: 'Was your first qualifying withdrawal in 2024? Check box 20 of your 2024 T4FHSA slips.',
  priorTaxableWithdrawal: 'Did you make a taxable withdrawal before 2025? Check box 22 of your earlier T4FHSA slips.',
  contributionsAfterFirstQualifying: 'Skip this question if your box 18 total is zero. How much of your 2025 box 18 total did you contribute after your first qualifying withdrawal? Check your records. Enter the full total if you first made one in 2024. Enter "0.00" if none.',
  sameAddress: 'Is the address on page 1 of your return the same as the address of the home you bought or built under the FHSA? Answer yes to tick box 68965. Do not enter an address.',
  contributions2024: 'From your 2025 statement, enter your total 2024 contributions for Schedule 15 line 7.',
  contributionsBeforeFirstQualifying2024: 'From the same statement, enter your 2024 contributions before your first qualifying withdrawal for line 8.',
  participationRoom2025: 'Enter your 2025 FHSA participation room from your CRA statement. Use the full room, including any re-participation room.',
  unsure: 'If you are unsure about any required answer, answer yes to the FHSA activity question.',
} as const;

export const FHSA_ACTIVITY_QUESTION = [
  'Did any of these apply to you in 2025 or earlier? Answer yes if any apply or you are unsure.',
  '',
  'Answer no to the whole list if all of this is true. In 2025 you did not open an FHSA, contribute to one or become entitled to one after a death. You have no 2025 T4FHSA slip. You were not over your FHSA participation room at any time in 2025. You have no earlier FHSA contributions left to deduct.',
  '',
  '- You made a designated withdrawal (box 38) or a designated transfer (box 36).',
  "- Money or property moved directly from an RRSP to your FHSA (box 32 or 34), or from your FHSA to someone else's plan. Leave out direct transfers from your FHSA to your own FHSA, RRSP or RRIF. If you took money out yourself and put it in another plan, that is a withdrawal. Enter it from box 22.",
  '- You became a successor holder or received or became entitled to FHSA property after a death (including box 24 or a beneficiary’s box 26).',
  '- Your FHSA participation period ended before 2025 because you turned 71 before then or made your first qualifying withdrawal in 2023.',
  `- Your contributions and RRSP transfers went over your FHSA participation room at any time, even if you later removed the excess. Before you compare, subtract any taxable withdrawals you had already made that year. If you opened your first FHSA in 2025, your room for 2025 is ${dollars(annual)}. Otherwise use the room on your 2025 CRA statement, which includes room from taxable withdrawals in earlier years.`,
  '- You want to claim a deduction on line 23200 for an amount in brackets in box 28.',
  '- You have other FHSA amounts to report that you have not entered here.',
  '- When you opened your first FHSA, you were under 18 or were not a resident of Canada. Also answer yes if you were over 71 at the end of that year.',
  '- Before opening your first FHSA, you lived in a home you owned or jointly owned as your main home. Count only the part of that year before opening and the four preceding calendar years. Include homes outside Canada.',
  '- During that same period, you lived in a main home owned or jointly owned by the spouse or common-law partner you had when you opened your first FHSA. Include homes outside Canada.',
].join('\n');

export const FHSA_EXCESS_REASON: Reason = {
  code: 'FHSA_EXCESS', cra: 'Schedule 15; Form RC728',
  message: 'These FHSA amounts indicate contributions above the participation room. If you made a taxable withdrawal before 2025, check that you entered it. Excess contributions may require a separate FHSA tax return. No estimate is shown.',
};
export const FHSA_AGE_REASON: Reason = {
  code: 'FHSA_UNDER_18', cra: 'Schedule 15; FHSA opening conditions',
  message: 'An FHSA holder must be at least 18. FHSA activity for someone under 18 is not covered, so no estimate is shown.',
};

const STATEMENT_KEYS = ['variableB2024', 'carryforward2025', 'annualLimitsPriorYears', 'deductionsPriorYears', 'unusedContributions'] as const;

function read(reader: Reader, raw: unknown, path: string, otherYear: boolean): FhsaInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no FHSA activity or deduction.');
  const obj = reader.object(raw, path, ['openedFirstIn2025', 'contributions2025', 'statement', 'amountToDeduct', 'withdrawals']);
  if (obj === undefined) return undefined;
  const openedFirstIn2025 = reader.boolean(obj, 'openedFirstIn2025', path);
  const contributions2025 = reader.requiredMoney(obj, 'contributions2025', path);
  const amountToDeduct = reader.money(obj, 'amountToDeduct', path);
  const rawStatement = reader.get(obj, 'statement');
  let statement: FhsaStatement | null = null;
  if (rawStatement !== null) {
    const statementPath = join(path, 'statement');
    const extra = ['contributions2024', 'contributionsBeforeFirstQualifying2024', 'participationRoom2025'] as const;
    const s = reader.object(rawStatement, statementPath, [...STATEMENT_KEYS, ...extra]);
    if (s === undefined) return undefined;
    const values = STATEMENT_KEYS.map(key => [key, reader.requiredMoney(s, key, statementPath)] as const);
    if (values.some(([, value]) => value === undefined)) return undefined;
    statement = Object.fromEntries([...values, ...extra.map(key => [key, reader.optionalMoney(s, key, statementPath)])]) as FhsaStatement;
  }
  if (openedFirstIn2025 === undefined || contributions2025 === undefined || amountToDeduct === undefined) return undefined;
  const needsSteps = contributions2025 > ZERO || !!statement?.unusedContributions;
  const ordinaryRoom = BigInt(annual) + BigInt(statement?.carryforward2025 ?? ZERO);
  const withdrawals = readWithdrawals(reader, reader.get(obj, 'withdrawals'), join(path, 'withdrawals'),
    !openedFirstIn2025, needsSteps, contributions2025, !!statement?.variableB2024 || !!statement?.participationRoom2025
      || BigInt(contributions2025) > ordinaryRoom);
  if (withdrawals === undefined) return undefined;
  const slipOnly = withdrawals && !needsSteps && !amountToDeduct;
  if (openedFirstIn2025 ? statement !== null : !statement && !slipOnly) {
    return reader.fail(join(path, 'statement'), 'Check your opening year. For an earlier opening, enter the 2025 statement unless you only have withdrawals and nothing to deduct.');
  }
  const claim = { openedFirstIn2025, contributions2025, statement, amountToDeduct, withdrawals };
  if (!otherYear) {
    const after = withdrawals?.contributionsAfterFirstQualifying ?? ZERO;
    if (after > contributions2025 || (withdrawals?.firstQualifyingIn2024 && after !== contributions2025)) {
      reader.fail(join(path, 'withdrawals.contributionsAfterFirstQualifying'), 'Line 2 cannot exceed box 18. If the first qualifying withdrawal was in 2024, enter all 2025 contributions.');
    }
    if (statement !== null) {
      const { contributions2024: row7, contributionsBeforeFirstQualifying2024: row8, participationRoom2025: room } = statement;
      const first = withdrawals?.firstQualifyingIn2024;
      if (row7 !== null || row8 !== null || (first && needsSteps)) {
        if (row7 === null || row8 === null || row8 > row7 || (!first && row7 !== row8)) {
          reader.fail(join(path, 'statement.contributionsBeforeFirstQualifying2024'), 'Enter both lines 7 and 8. Line 8 cannot exceed line 7 and must equal it unless you first made a qualifying withdrawal in 2024.');
        } else if (BigInt(row7 - row8) + BigInt(after) > BigInt(Number.MAX_SAFE_INTEGER)) {
          reader.fail(join(path, 'statement.contributions2024'), 'The contributions after your first qualifying withdrawal are too large for line 11.');
        }
      }
      if ((withdrawals?.priorTaxableWithdrawal && contributions2025 && room === null) || (room && !withdrawals?.priorTaxableWithdrawal)) {
        reader.fail(join(path, 'statement.participationRoom2025'), 'Enter your 2025 participation room for contributions after an earlier taxable withdrawal. Otherwise leave it blank.');
      }
      const { carryforward2025, annualLimitsPriorYears, deductionsPriorYears, unusedContributions } = statement;
      if (carryforward2025 > carryforwardMax) reader.fail(join(path, 'statement.carryforward2025'), 'The FHSA carryforward exceeds the CRA maximum. Check row 15 of your 2025 statement.');
      if (annualLimitsPriorYears > priorMax) reader.fail(join(path, 'statement.annualLimitsPriorYears'), 'The prior annual limits exceed the room available in 2023 and 2024. Check row 42 of your 2025 statement.');
      if (BigInt(annualLimitsPriorYears) + BigInt(carryforward2025) > BigInt(priorMax)) reader.fail(join(path, 'statement.carryforward2025'), 'Prior annual limits plus carryforward cannot exceed the room accumulated in 2023 and 2024. Check rows 15 and 42 of your 2025 statement.');
      if (deductionsPriorYears > annualLimitsPriorYears) reader.fail(join(path, 'statement.deductionsPriorYears'), 'Prior deductions cannot exceed prior annual limits. Check rows 42 and 44 of your 2025 statement.');
      // BigInt catches totals outside the safe cents range before any tax math runs.
      const row3 = BigInt(contributions2025) - BigInt(after);
      const available = BigInt(unusedContributions) + row3;
      const accumulated = BigInt(statement.variableB2024) + BigInt(annualLimitsPriorYears);
      if (BigInt(row8 ?? ZERO) > accumulated) {
        reader.fail(join(path, 'statement.contributionsBeforeFirstQualifying2024'), 'Check line 8. Contributions before the withdrawal cannot exceed the prior annual limits plus variable B.');
      }
      if (available > BigInt(Number.MAX_SAFE_INTEGER) || BigInt(statement.variableB2024) + row3 > BigInt(Number.MAX_SAFE_INTEGER)) {
        reader.fail(path, 'The combined FHSA amounts are too large. Check the contributions and statement amounts.');
      }
      if (BigInt(unusedContributions) + BigInt(deductionsPriorYears) > accumulated) {
        reader.fail(join(path, 'statement.unusedContributions'), 'Unused contributions plus prior deductions cannot exceed contributions reflected in the prior annual limits and variable B. Check your 2025 statement.');
      }
    }
    if (reader.problems.length === 0 && !hasExcess(claim)) {
      const limit = maximumDeduction(claim);
      if (amountToDeduct !== null && amountToDeduct > limit) {
        reader.fail(join(path, 'amountToDeduct'), 'The deduction cannot exceed either Schedule 15 row 51 or the contributions available on row 56.');
      }
    }
  }
  return claim;
}

// Schedule 15, without designated amounts or RRSP transfers. Only validated amounts reach this check.
function maximumDeduction({ contributions2025, statement: s, withdrawals }: FhsaInput): Cents {
  const row3 = subtract(contributions2025, withdrawals?.contributionsAfterFirstQualifying ?? ZERO);
  const row40 = minCents(add(row3, s?.variableB2024 ?? ZERO), add(annual, s?.carryforward2025 ?? ZERO));
  const row45 = add(row40, subtract(s?.annualLimitsPriorYears ?? ZERO, s?.deductionsPriorYears ?? ZERO));
  // The prior limits plus this year's limit cannot reach the lifetime cap in 2025.
  return minCents(row45, add(row3, s?.unusedContributions ?? ZERO));
}

function hasExcess({ contributions2025, statement, withdrawals }: FhsaInput): boolean {
  if (statement?.variableB2024 && !withdrawals?.priorTaxableWithdrawal) return true;
  const room = withdrawals?.priorTaxableWithdrawal ? BigInt(statement?.participationRoom2025 ?? ZERO)
    : BigInt(annual) + BigInt(statement?.carryforward2025 ?? ZERO);
  // Even the most favourable ordering fails. The activity question catches an earlier excess.
  const taxable = withdrawals?.slips.reduce((sum, slip) => sum + BigInt(slip.box22 ?? ZERO), 0n) ?? 0n;
  return BigInt(contributions2025) > room + taxable;
}

export const fhsa: Section<FhsaInput | null> = {
  none: null,
  read,
  reasons: (value, path, person) => value === null || (!value.openedFirstIn2025 && value.contributions2025 === ZERO
    && (value.amountToDeduct ?? ZERO) === ZERO && !Object.values(value.statement ?? {}).some(Boolean)
    && !value.withdrawals?.firstQualifyingIn2024 && !value.withdrawals?.priorTaxableWithdrawal
    && !value.withdrawals?.slips.some(slip => Object.values(slip).some(Boolean))) ? [] : [
    ...withdrawalReasons(value.withdrawals?.slips ?? [], path),
    ...(person.birthYear < earliestBirthYear ? [reasonAt(path, {
      code: 'FHSA_END', cra: 'Schedule 15, Step 2',
      message: 'Your FHSA participation period ended before 2025. BrightTax cannot handle this return.',
    })] : []),
    ...(person.birthYear > latestBirthYear ? [reasonAt(path, FHSA_AGE_REASON)] : []),
    ...(hasExcess(value) ? [reasonAt(path, FHSA_EXCESS_REASON)] : []),
  ],
  warnings(value, path) {
    if (!value) return [];
    const slips = value.withdrawals?.slips ?? [];
    const notes = [];
    if (slips.some(slip => slip.box22)) notes.push({
      code: 'FHSA_ROOM', field: path,
      message: `A taxable withdrawal can add to your FHSA participation room for later years, unless your participation period has ended. The period ends on December 31 of whichever comes first: the year of the 15th anniversary of opening your first FHSA, the year you turn 71, or the year after your first qualifying withdrawal. Check your next CRA statement before contributing. You can never deduct contributions made after your first qualifying withdrawal. The extra room does not raise your ${dollars(lifetime)} lifetime deduction limit.`,
    });
    if (slips.some(slip => (slip.box28 ?? ZERO) < ZERO)) notes.push({
      code: 'FHSA_SECURITY', field: path,
      message: 'An amount in brackets in box 28 may qualify for a deduction on line 23200. This estimate leaves it out. Check before filing.',
    });
    if (value.withdrawals && value.amountToDeduct !== null && value.amountToDeduct < maximumDeduction(value)) notes.push({
      code: 'FHSA_UNUSED', field: join(path, 'amountToDeduct'),
      message: 'You chose less than the available FHSA deduction. Check Schedule 15 line 58 for contributions left to deduct in a future year.',
    });
    return notes;
  },
  feeds: (value, path) => withdrawalFeeds(value?.withdrawals?.slips ?? [], path),
};
