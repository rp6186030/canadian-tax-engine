// Schedule 15 E (25), Steps 1–3. Sources and the scope of each question: docs/fhsa-2025.md.
import federal2025 from '../../../data/2025/federal.json';
import { add, minCents, parseDollars, subtract, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type FhsaStatement = {
  readonly variableB2024: Cents;
  readonly carryforward2025: Cents;
  readonly annualLimitsPriorYears: Cents;
  readonly deductionsPriorYears: Cents;
  readonly unusedContributions: Cents;
};
export type FhsaInput = {
  readonly openedFirstIn2025: boolean;
  readonly contributions2025: Cents;
  readonly statement: FhsaStatement | null;
  readonly amountToDeduct: Cents | null;
};

// Input checks have no supplied rate file. Read the same 2025 data as the calculation.
const annual = parseDollars(federal2025.values.fhsaAnnualAmount.amount);
const carryforwardMax = parseDollars(federal2025.values.fhsaCarryforwardMaximum.amount);
const priorMax = parseDollars(federal2025.values.fhsaPriorAnnualLimitsMaximum.amount);
const earliestBirthYear = Number(federal2025.values.fhsaEarliestBirthDate.date.slice(0, 4));
const latestBirthYear = Number(federal2025.values.fhsaLatestBirthDate.date.slice(0, 4));

export const FHSA_ENTRY_QUESTIONS = {
  openedFirstIn2025: 'Did you open your first FHSA in 2025? Answer yes even if you made no contribution. This records the tick in Schedule 15 box 68930.',
  contributions2025: 'Enter the total in box 18 of all your 2025 T4FHSA slips. Include only your own contributions made from January 1 to December 31, 2025. Do not include contributions made in 2026. Enter "0.00" if there were none.',
  statement: 'If you opened your first FHSA before 2025, use your 2025 FHSA participation room statement to fill Schedule 15 rows 4, 15, 42, 44 and 52. Use the statement for 2025, including any reassessment. If you opened your first FHSA in 2025, leave the statement blank. If you are unsure which statement or amounts to use, answer yes to the FHSA activity question.',
  amountToDeduct: 'How much do you want to deduct for 2025? Leave this blank to deduct the most allowed. Enter "0.00" to carry all available contributions forward. Your choice cannot exceed either Schedule 15 row 51 or row 56.',
} as const;

export const FHSA_ACTIVITY_QUESTION = [
  'Does any of this apply to your FHSAs? Answer yes if any sentence applies or you are unsure.',
  '- You made a withdrawal in 2025 or an earlier year, including a qualifying, taxable or designated withdrawal.',
  '- You transferred property from an RRSP to an FHSA in 2025 or an earlier year.',
  '- You made a transfer out of an FHSA in 2025 or an earlier year, including a designated transfer or a transfer to another FHSA.',
  '- You became a successor holder in 2025 or an earlier year.',
  '- Your maximum participation period ended in 2025 or an earlier year. It ends on December 31 of the earliest of the year of the fifteenth anniversary of opening your first FHSA, the year you turn 71, or the year after your first qualifying withdrawal.',
  '- Your contributions and RRSP transfers exceeded your FHSA participation room in 2025 or an earlier year.',
  '- You have FHSA activity or a T4FHSA amount for 2025 that these entries do not cover. Opening your first FHSA, your own box 18 contributions and claiming an unused contribution are covered.',
  '- You opened your first FHSA before you turned 18, or you were older than 71 at the end of that year.',
  '- You were not a resident of Canada when you opened your first FHSA.',
  '- Before opening your first FHSA, you lived as your principal residence in a home you owned or jointly owned in that calendar year or the four preceding calendar years. This includes a home outside Canada.',
  '- You had a spouse or common-law partner when you opened your first FHSA, and you lived as your principal residence in a home they owned or jointly owned in that calendar year before opening or the four preceding calendar years. This includes a home outside Canada.',
].join('\n');

export const FHSA_EXCESS_REASON: Reason = {
  code: 'FHSA_EXCESS', cra: 'Schedule 15; Form RC728',
  message: 'These FHSA amounts indicate contributions above the participation room. Excess contributions may require a separate FHSA tax return. No estimate is shown.',
};
export const FHSA_AGE_REASON: Reason = {
  code: 'FHSA_UNDER_18', cra: 'Schedule 15; FHSA opening conditions',
  message: 'An FHSA holder must be at least 18. FHSA activity for someone under 18 is not covered, so no estimate is shown.',
};

const STATEMENT_KEYS = ['variableB2024', 'carryforward2025', 'annualLimitsPriorYears', 'deductionsPriorYears', 'unusedContributions'] as const;

function read(reader: Reader, raw: unknown, path: string, otherYear: boolean): FhsaInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no FHSA activity or deduction.');
  const obj = reader.object(raw, path, ['openedFirstIn2025', 'contributions2025', 'statement', 'amountToDeduct']);
  if (obj === undefined) return undefined;
  const openedFirstIn2025 = reader.boolean(obj, 'openedFirstIn2025', path);
  const contributions2025 = reader.requiredMoney(obj, 'contributions2025', path);
  const amountToDeduct = reader.money(obj, 'amountToDeduct', path);
  const rawStatement = reader.get(obj, 'statement');
  let statement: FhsaStatement | null = null;
  if (rawStatement !== null) {
    const statementPath = join(path, 'statement');
    const s = reader.object(rawStatement, statementPath, STATEMENT_KEYS);
    if (s === undefined) return undefined;
    const values = STATEMENT_KEYS.map(key => [key, reader.requiredMoney(s, key, statementPath)] as const);
    if (values.some(([, value]) => value === undefined)) return undefined;
    statement = Object.fromEntries(values) as FhsaStatement;
  }
  if (openedFirstIn2025 === undefined || contributions2025 === undefined || amountToDeduct === undefined) return undefined;
  if (openedFirstIn2025 !== (statement === null)) {
    return reader.fail(join(path, 'statement'), 'Leave the statement blank only if you opened your first FHSA in 2025. Otherwise enter your 2025 statement amounts.');
  }
  if (!otherYear) {
    if (statement !== null) {
      const { carryforward2025, annualLimitsPriorYears, deductionsPriorYears, unusedContributions } = statement;
      if (carryforward2025 > carryforwardMax) reader.fail(join(path, 'statement.carryforward2025'), 'The FHSA carryforward exceeds the CRA maximum. Check row 15 of your 2025 statement.');
      if (annualLimitsPriorYears > priorMax) reader.fail(join(path, 'statement.annualLimitsPriorYears'), 'The prior annual limits exceed the room available in 2023 and 2024. Check row 42 of your 2025 statement.');
      if (BigInt(annualLimitsPriorYears) + BigInt(carryforward2025) > BigInt(priorMax)) reader.fail(join(path, 'statement.carryforward2025'), 'Prior annual limits plus carryforward cannot exceed the room accumulated in 2023 and 2024. Check rows 15 and 42 of your 2025 statement.');
      if (deductionsPriorYears > annualLimitsPriorYears) reader.fail(join(path, 'statement.deductionsPriorYears'), 'Prior deductions cannot exceed prior annual limits. Check rows 42 and 44 of your 2025 statement.');
      // BigInt catches totals outside the safe cents range before any tax math runs.
      const available = BigInt(unusedContributions) + BigInt(contributions2025);
      const accumulated = BigInt(statement.variableB2024) + BigInt(annualLimitsPriorYears);
      if (available > BigInt(Number.MAX_SAFE_INTEGER) || accumulated + BigInt(contributions2025) > BigInt(Number.MAX_SAFE_INTEGER)) {
        reader.fail(path, 'The combined FHSA amounts are too large. Check the contributions and statement amounts.');
      }
      if (BigInt(unusedContributions) + BigInt(deductionsPriorYears) > accumulated) {
        reader.fail(join(path, 'statement.unusedContributions'), 'Unused contributions plus prior deductions cannot exceed contributions reflected in the prior annual limits and variable B. Check your 2025 statement.');
      }
    }
    // Excess contributions are unsupported, not a claim error. Do not calculate their limit here.
    if (reader.problems.length === 0 && !hasExcess({ openedFirstIn2025, contributions2025, statement, amountToDeduct })) {
      const limit = add(minCents(contributions2025, add(annual, statement?.carryforward2025 ?? ZERO)),
        subtract(statement?.annualLimitsPriorYears ?? ZERO, statement?.deductionsPriorYears ?? ZERO));
      const available = add(contributions2025, statement?.unusedContributions ?? ZERO);
      if (amountToDeduct !== null && amountToDeduct > minCents(limit, available)) {
        reader.fail(join(path, 'amountToDeduct'), 'The deduction cannot exceed either Schedule 15 row 51 or the contributions available on row 56.');
      }
    }
  }
  return { openedFirstIn2025, contributions2025, statement, amountToDeduct };
}

function hasExcess(value: FhsaInput): boolean {
  return (value.statement?.variableB2024 ?? ZERO) > ZERO
    || BigInt(value.contributions2025) > BigInt(annual) + BigInt(value.statement?.carryforward2025 ?? ZERO);
}

export const fhsa: Section<FhsaInput | null> = {
  none: null,
  read,
  reasons: (value, path, person) => value === null || (!value.openedFirstIn2025 && value.contributions2025 === ZERO
    && (value.amountToDeduct ?? ZERO) === ZERO && Object.values(value.statement ?? {}).every(amount => amount === ZERO)) ? [] : [
    ...(person.birthYear < earliestBirthYear ? [reasonAt(path, {
      code: 'FHSA_END', cra: 'Schedule 15, Step 2',
      message: 'Your FHSA participation period ended before 2025. BrightTax cannot handle this return.',
    })] : []),
    ...(person.birthYear > latestBirthYear ? [reasonAt(path, FHSA_AGE_REASON)] : []),
    ...(hasExcess(value) ? [reasonAt(path, FHSA_EXCESS_REASON)] : []),
  ],
  warnings: () => [],
  feeds: () => [],
};
