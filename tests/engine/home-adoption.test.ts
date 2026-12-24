// Home buyers' amounts (T1 31270, SK428 58357), home accessibility expenses (5000-D1 Line 31285
// worksheet, T1 31285) and adoption expenses (T1 31300). Every expected answer is worked by hand
// from 5000-R E (25) page 6, 5000-D1 E (25) page 4, 5008-C E (25) page 2, 5008-PC, Form T691 E (25)
// and the canada.ca pages for lines 31270, 31285 and 31300.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  ADOPTION_CLAIMED_BY_OTHER_PARENT_QUESTION, ADOPTION_CONDITIONS_QUESTION,
  ADOPTION_EXPENSES_QUESTION, ADOPTION_REIMBURSED_QUESTION,
} from '../../engine/input/sections/adoptions';
import {
  HOME_ACCESSIBILITY_CLAIMED_BY_OTHERS_QUESTION, HOME_ACCESSIBILITY_CONDITIONS_QUESTION,
  HOME_ACCESSIBILITY_EXPENSES_QUESTION,
} from '../../engine/input/sections/homeAccessibility';
import {
  HOME_BUYERS_FEDERAL_AMOUNT_QUESTION, HOME_BUYERS_FEDERAL_CONDITIONS_QUESTION,
  HOME_BUYERS_SK_AMOUNT_QUESTION, HOME_BUYERS_SK_CONDITIONS_QUESTION,
} from '../../engine/input/sections/homeBuyers';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { QUESTIONS } from '../../engine/input/scope';
import { formatDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { lineKey, type FormId, type Result, type ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;

const read = (path: string): unknown => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const rateFiles = {
  federal: parseRateFile(read('data/2025/federal.json')),
  saskatchewan: parseRateFile(read('data/2025/saskatchewan.json')),
};

// An invented person with one T4. With no claim, $60,000 of pay gives:
// taxable income $59,435.00; federal tax $8,741.68, credits 14.5% of $21,380.75 = $3,100.21,
// line 42000 = $5,641.47; SK tax $6,360.12, credits 10.5% of $23,271.75 = $2,443.53,
// SK428 line 82 = $3,916.59; line 43500 = $9,558.06 less $9,000.00 deducted = $558.06 owing.
// At $20,000 pay: line 42000 = $158.09, SK428 line 82 = $0.00, $500.00 deducted -> refund $341.91.
const LOW = { box14: '20000.00', box16: '981.75', box18: '328.00', box22: '500.00' };
const entries = (claims: Loose, slip: Loose = {}, top: Loose = {}): Loose => ({
  ...NO_ENTRIES,
  taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: [{
    box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null, box22: '9000.00',
    box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
    hasOtherBoxesOrCodes: false, ...slip,
  }],
  ...claims,
  ...top,
});

const buyers = (changes: Loose = {}): Loose => ({
  homeBuyers: {
    federal: '10000.00', saskatchewan: '15000.00',
    meetsFederalConditions: true, meetsSaskatchewanConditions: true,
    ...changes,
  },
});
const access = (changes: Loose = {}): Loose => ({
  homeAccessibility: { expenses: '10000.00', claimedByOthers: '0.00', meetsConditions: true, ...changes },
});
const child = (changes: Loose = {}): Loose => ({
  expenses: '10000.00', reimbursed: '0.00', claimedByOtherParent: '0.00', finalizedIn2025: true, ...changes,
});

function estimate(claims: Loose, slip: Loose = {}) {
  const answer = calculateReturn(entries(claims, slip), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const find = (result: Result, form: FormId, line: string, part?: string): ResultLine | undefined =>
  result.lines.find(found => lineKey(found.ref) === lineKey(part === undefined ? { form, line } : { form, part, line }));
const money = (result: Result, form: FormId, line: string, part?: string): string | null => {
  const found = find(result, form, line, part);
  return found === undefined || found.value.kind !== 'money' ? null : formatDollars(found.value.amount);
};
const outcome = (claims: Loose, slip: Loose = {}): string => {
  const { outcome: found } = estimate(claims, slip);
  return found.kind === 'zero' ? 'zero' : `${found.kind} ${formatDollars(found.amount)}`;
};
const accessRows = (result: Result): Record<string, string | null> =>
  Object.fromEntries(result.lines
    .filter(line => line.ref.form === '5000-D1' && line.ref.part === 'Line 31285 worksheet')
    .map(line => [line.ref.line, line.value.kind === 'money' ? formatDollars(line.value.amount) : null]));

describe('home buyers amounts (T1 31270 and SK428 58357)', () => {
  // Full claim: federal 33500 = 31,380.75 -> 33800 = 4,550.21 -> 42000 = 4,191.47.
  // SK 58800 = 38,271.75 -> 58840 = 4,018.53 -> SK428 82 = 2,341.59.
  // 43500 = 6,533.06 less 9,000.00 = refund 2,466.94.
  test('full federal ($10,000) and Saskatchewan ($15,000) claim', () => {
    const { result } = estimate(buyers());
    expect(money(result, 'T1', '31270')).toBe('$10,000.00');
    expect(money(result, 'SK428', '58357')).toBe('$15,000.00');
    expect(money(result, 'T1', '33500')).toBe('$31,380.75');
    expect(money(result, 'T1', '42000')).toBe('$4,191.47');
    expect(money(result, 'SK428', '82')).toBe('$2,341.59');
    expect(outcome(buyers())).toBe('refund $2,466.94');
  });

  // Split: federal 4,000 (33500 = 25,380.75 -> 33800 = 3,680.21 -> 42000 = 5,061.47);
  // SK 7,500 (58800 = 30,771.75 -> 58840 = 3,231.03 -> SK428 82 = 3,129.09).
  // 43500 = 8,190.56 less 9,000.00 = refund 809.44.
  test('split shares between joint buyers', () => {
    const claim = buyers({ federal: '4000.00', saskatchewan: '7500.00' });
    const { result } = estimate(claim);
    expect(money(result, 'T1', '31270')).toBe('$4,000.00');
    expect(money(result, 'SK428', '58357')).toBe('$7,500.00');
    expect(money(result, 'T1', '42000')).toBe('$5,061.47');
    expect(money(result, 'SK428', '82')).toBe('$3,129.09');
    expect(outcome(claim)).toBe('refund $809.44');
  });

  test('one cent boundaries', () => {
    const min = estimate(buyers({ federal: '0.01', saskatchewan: '0.01' })).result;
    expect(money(min, 'T1', '31270')).toBe('$0.01');
    expect(money(min, 'SK428', '58357')).toBe('$0.01');
    const justUnder = estimate(buyers({ federal: '9999.99', saskatchewan: '14999.99' })).result;
    expect(money(justUnder, 'T1', '31270')).toBe('$9,999.99');
    expect(money(justUnder, 'SK428', '58357')).toBe('$14,999.99');
  });

  // Federal only (e.g. GRP First Home Plan loan rules out SK): 4,191.47 + 3,916.59 - 9,000.00 = -891.94.
  test('federal only when Saskatchewan conditions are not met', () => {
    const claim = buyers({ federal: '10000.00', saskatchewan: '0.00', meetsFederalConditions: true, meetsSaskatchewanConditions: false });
    const { result } = estimate(claim);
    expect(money(result, 'T1', '31270')).toBe('$10,000.00');
    expect(find(result, 'SK428', '58357')).toBeUndefined();
    expect(outcome(claim)).toBe('refund $891.94');
  });

  // SK only (e.g. other buyer claimed all of federal): 5,641.47 + 2,341.59 - 9,000.00 = -1,016.94.
  test('Saskatchewan only when federal share is zero and both conditions are met', () => {
    const claim = buyers({ federal: '0.00', saskatchewan: '15000.00', meetsFederalConditions: true, meetsSaskatchewanConditions: true });
    const { result } = estimate(claim);
    expect(find(result, 'T1', '31270')).toBeUndefined();
    expect(money(result, 'SK428', '58357')).toBe('$15,000.00');
    expect(outcome(claim)).toBe('refund $1,016.94');
  });

  test('non-refundable: low income refunds only the tax deducted', () => {
    expect(outcome({}, LOW)).toBe('refund $341.91');
    expect(outcome(buyers(), LOW)).toBe('refund $500.00');
  });

  test.each([
    ['federal > 0 with federal conditions false',
      { federal: '1000.00', saskatchewan: '0.00', meetsFederalConditions: false, meetsSaskatchewanConditions: true },
      [['HOME_BUYERS_FEDERAL_CONDITIONS_NOT_MET', 'homeBuyers.meetsFederalConditions']]],
    ['SK > 0 with federal conditions false (5008-PC requires meeting line 31270 rules)',
      { federal: '0.00', saskatchewan: '5000.00', meetsFederalConditions: false, meetsSaskatchewanConditions: true },
      [['HOME_BUYERS_FEDERAL_CONDITIONS_NOT_MET', 'homeBuyers.meetsFederalConditions']]],
    ['SK > 0 with SK conditions false',
      { federal: '10000.00', saskatchewan: '5000.00', meetsFederalConditions: true, meetsSaskatchewanConditions: false },
      [['HOME_BUYERS_SK_CONDITIONS_NOT_MET', 'homeBuyers.meetsSaskatchewanConditions']]],
    ['both > 0 with both conditions false gives both reasons once',
      { federal: '10000.00', saskatchewan: '15000.00', meetsFederalConditions: false, meetsSaskatchewanConditions: false },
      [
        ['HOME_BUYERS_FEDERAL_CONDITIONS_NOT_MET', 'homeBuyers.meetsFederalConditions'],
        ['HOME_BUYERS_SK_CONDITIONS_NOT_MET', 'homeBuyers.meetsSaskatchewanConditions'],
      ]],
  ])('blocked when %s', (_name, changes, expected) => {
    const answer = calculateReturn(entries(buyers(changes)), rateFiles);
    expect(answer.status).toBe('unsupported');
    if (answer.status !== 'unsupported') return;
    expect(answer.reasons.map(r => [r.code, r.field])).toEqual(expected);
  });

  test('questions state every federal and Saskatchewan rule and share limit in full', () => {
    expect(HOME_BUYERS_FEDERAL_AMOUNT_QUESTION).toBe([
      'Enter your share of the federal home buyers\' amount, up to $10,000.00.',
      'If more than one eligible buyer bought the same home, you can split the claim, but the combined total for that home cannot be more than $10,000.00.',
      'Enter "0.00" if you are not claiming the federal amount.',
    ].join(' '));
    expect(HOME_BUYERS_SK_AMOUNT_QUESTION).toBe([
      'Enter your share of the Saskatchewan first-time home buyers\' amount, up to $15,000.00.',
      'If more than one eligible buyer bought the same home, you can split the claim, but the combined total for that home cannot be more than $15,000.00.',
      'Enter "0.00" if you are not claiming the Saskatchewan amount.',
    ].join(' '));
    expect(HOME_BUYERS_FEDERAL_CONDITIONS_QUESTION).toBe([
      'Answer yes only if all of this is true.',
      'You or your spouse or common-law partner acquired a qualifying home in Canada in 2025 (an existing home or a home under construction, such as a house, townhouse, mobile home, condo, apartment, or a co-operative housing share that gives you ownership and an equity interest, not only a right to tenancy).',
      'The home is registered in your name or your spouse’s or common-law partner’s name under the applicable land registration system.',
      'You did not live in another home inside or outside Canada that you or your spouse or common-law partner owned in 2025 or in any of the four preceding years (2021 to 2024).',
      'You do not have to meet this four-year rule if either you are eligible for the disability tax credit for 2025, or you acquired the home for the benefit of a related person who is eligible for the disability tax credit for 2025.',
      'In either disability case, the purchase must be made to allow the person with the disability to live in a home that is more accessible or better suited to their needs.',
      'You intend that you, or the related person with a disability, will occupy the home as a principal place of residence no later than one year after it is acquired.',
      'Only eligible people may split the claim. If you are unsure, answer no. If you split the claim, the total of all amounts claimed for that home is no more than $10,000.',
    ].join(' '));
    expect(HOME_BUYERS_SK_CONDITIONS_QUESTION).toBe([
      'Answer yes only if all of this is true.',
      'You meet the rules for the federal home buyers\' amount (line 31270).',
      'The qualifying home is located in Saskatchewan and is registered in your name or your spouse’s or common-law partner’s name with the Land Titles Registry.',
      'You did not previously own another home during 2025 or in any of the previous four years (2021 to 2024).',
      'You occupy the home within one year of purchase.',
      'You did not receive a loan through the Graduate Retention Program First Home Plan.',
      'Only eligible people may split the claim. If you are unsure, answer no. If you split the claim, the total of all amounts claimed for that home is no more than $15,000.',
    ].join(' '));
  });
});

describe('home accessibility expenses (5000-D1 Line 31285 and T1 31285)', () => {
  // 25,000 capped at 20,000, less 6,000 claimed by others = 14,000.
  // Federal: 33500 = 35,380.75 -> 33800 = 5,130.21 -> 42000 = 3,611.47.
  // SK unchanged: 3,916.59. 43500 = 7,528.06 less 9,000.00 = refund 1,471.94.
  test('caps expenses at $20,000, subtracts claimedByOthers, and reaches the refund', () => {
    const claim = access({ expenses: '25000.00', claimedByOthers: '6000.00' });
    const { result } = estimate(claim);
    expect(accessRows(result)).toEqual({ 1: '$25,000.00', 2: '$20,000.00', 3: '$6,000.00', 4: '$14,000.00' });
    expect(money(result, 'T1', '31285')).toBe('$14,000.00');
    expect(money(result, 'T1', '42000')).toBe('$3,611.47');
    expect(money(result, 'SK428', '82')).toBe('$3,916.59');
    expect(outcome(claim)).toBe('refund $1,471.94');
  });

  test.each([
    ['0.01', '0.00', '$0.01', '$0.01', '$0.00', '$0.01'],
    ['19999.99', '0.00', '$19,999.99', '$19,999.99', '$0.00', '$19,999.99'],
    ['20000.00', '0.00', '$20,000.00', '$20,000.00', '$0.00', '$20,000.00'],
    ['20000.01', '0.00', '$20,000.01', '$20,000.00', '$0.00', '$20,000.00'],
    ['25000.00', '20000.00', '$25,000.00', '$20,000.00', '$20,000.00', '$0.00'],
    ['10000.00', '10000.00', '$10,000.00', '$10,000.00', '$10,000.00', '$0.00'],
  ])('expenses %s, others %s -> rows and T1 31285 = %s', (expenses, claimedByOthers, r1, r2, r3, r4) => {
    const { result } = estimate(access({ expenses, claimedByOthers }));
    expect(accessRows(result)).toEqual({ 1: r1, 2: r2, 3: r3, 4: r4 });
    expect(money(result, 'T1', '31285')).toBe(r4);
  });

  test('non-refundable at low income', () => {
    expect(outcome(access({ expenses: '20000.00' }), LOW)).toBe('refund $500.00');
  });

  test('conditions not met gives a reason and no number when expenses are above zero', () => {
    for (const expenses of ['0.01', '5000.00']) {
      expect(calculateReturn(entries(access({ expenses, meetsConditions: false })), rateFiles)).toEqual({
        status: 'unsupported',
        reasons: [expect.objectContaining({ code: 'HOME_ACCESSIBILITY_CONDITIONS_NOT_MET', field: 'homeAccessibility.meetsConditions' })],
      });
    }
  });

  test('questions state every claimant, dwelling and expense rule in full', () => {
    expect(HOME_ACCESSIBILITY_EXPENSES_QUESTION).toBe([
      'Enter the total eligible home accessibility expenses paid or incurred in 2025 for the eligible dwelling, including all applicable taxes, before the $20,000.00 annual limit.',
      'Only one dwelling can qualify for a qualifying individual at a time.',
      'If different dwellings qualified at different times in 2025, include the eligible expenses for each, subject to one annual limit of $20,000.',
      'For a condominium or co-operative housing corporation, enter only your share of eligible common-area expenses.',
      'Do not subtract federal, provincial or territorial government grants, forgivable loans or tax credits, and generally do not subtract reasonable vendor or manufacturer rebates or incentives.',
      'The $20,000.00 limit applies per qualifying individual across all eligible dwellings in 2025 and is also shared per eligible dwelling when more than one qualifying individual lives there.',
      'Enter "0.00" if there were none.',
    ].join(' '));
    expect(HOME_ACCESSIBILITY_CLAIMED_BY_OTHERS_QUESTION).toBe([
      'Enter the total amount claimed on line 31285 by other qualifying individuals and eligible individuals living in the same eligible dwelling.',
      'The combined claim for the dwelling (and for any one qualifying individual across moves in 2025) cannot be more than $20,000.00, and this entry cannot be more than the lesser of your total eligible expenses and $20,000.00.',
      'Enter "0.00" if no one else is claiming an amount for the dwelling.',
    ].join(' '));
    expect(HOME_ACCESSIBILITY_CONDITIONS_QUESTION.split('\n')).toEqual([
      'Answer yes only if every condition below is true for the expenses you entered.',
      [
        'Claimant: You are either a qualifying individual (eligible for the disability tax credit at any time in 2025, or 65 years of age or older at the end of 2025) or an eligible individual claiming for a qualifying individual.',
        'An eligible individual is: (1) the qualifying individual\'s spouse or common-law partner; (2) a parent, grandparent, child (including the child\'s spouse or common-law partner), grandchild, brother, sister, aunt, uncle, nephew or niece of the qualifying individual or of their spouse or common-law partner who claimed the amount for an eligible dependant, the Canada caregiver amount for spouse or common-law partner, or eligible dependant age 18 or older, or the Canada caregiver amount for other infirm dependants age 18 or older for the qualifying individual — or could have claimed one of those amounts if the qualifying individual had no income, had been 18 or older in 2025 (if a child), was not married or in a common-law partnership (for the eligible dependant amount), or was 65 or older at the end of 2025 without eligibility for the disability tax credit and was dependent on you because of mental or physical infirmity (for the Canada caregiver amount for other infirm dependants age 18 or older); or (3) if (2) does not apply, someone who is entitled to claim the disability amount for the qualifying individual, or would be entitled to if no amount was claimed for 2025 by the qualifying individual or their spouse or common-law partner.',
      ].join(' '),
      [
        'Dwelling: The expenses are for an eligible dwelling in Canada owned alone or jointly by the qualifying individual and ordinarily inhabited (or expected to be ordinarily inhabited) in 2025 by the qualifying individual, or owned alone or jointly by you and ordinarily inhabited (or expected to be ordinarily inhabited) in 2025 by both you and the qualifying individual when the qualifying individual did not, throughout 2025, own (alone or jointly) and ordinarily inhabit another housing unit in Canada.',
        'A share of the capital stock of a co-operative housing corporation counts only if it was acquired for the sole purpose of acquiring the right to inhabit the housing unit owned by the corporation.',
        'Land under the dwelling and adjacent land up to half a hectare (1.24 acres) counts as part of the dwelling.',
        'Only one dwelling can qualify for the qualifying individual at a time.',
        'If different dwellings qualified at different times in 2025, include the eligible expenses for each, subject to one annual limit of $20,000, and that $20,000 limit is also shared per eligible dwelling when more than one qualifying individual lives there.',
      ].join(' '),
      [
        'Renovation and expenses: The renovation or alteration is enduring and integral to the dwelling (not an item that will not become a permanent part of it) and either allows the qualifying individual to gain access to or be mobile or functional within the dwelling, or reduces their risk of harm within the dwelling or in gaining access to it.',
        'The expenses were paid or incurred in 2025 for work performed and goods acquired in 2025, and are backed by itemized agreements, invoices or receipts that identify the supplier (including business address and GST/HST number if applicable), the work or goods (including the address where work was done), the dates and the amounts, plus other proof of payment if the records do not show payment in full (and, where applicable, a statement from the condominium or co-operative housing corporation signed by an authorized individual).',
        'For a condominium or co-operative housing corporation, you included only your share of eligible common-area expenses.',
        'You did not include the value of your own labour or tools for work you did yourself, and you did not include goods or services provided by a person related to either the qualifying individual or the eligible individual unless that person is registered for GST/HST under the Excise Tax Act.',
        'If part of the dwelling is used to earn business or rental income, you included only the personal-use portion (dividing whole-dwelling or common-area costs between personal and income-earning use).',
        'You did not include property that can be used independently of the renovation, annual, recurring or routine repairs or maintenance, household appliances, electronic home-entertainment devices, housekeeping, security monitoring, gardening, outdoor maintenance or similar services, financing costs, or renovations done mainly to increase or maintain the dwelling\'s value.',
        'Government assistance (grants, forgivable loans or tax credits) does not reduce eligible expenses, and reasonable vendor or manufacturer rebates or incentives generally do not reduce them either.',
      ].join(' '),
    ]);
  });
});

describe('adoption expenses (T1 31300)', () => {
  // Child 1: min(25,000 - 3,000, 19,580) - 5,000 = 14,580.
  // Child 2: min(12,000 - 2,000, 19,580) - 4,000 = 6,000. Total = 20,580.
  // Federal: 33500 = 41,960.75 -> 33800 = 6,084.31 -> 42000 = 2,657.37.
  // SK unchanged ($0 provincial credit): 3,916.59. 43500 = 6,573.96 -> refund 2,426.04.
  test('two children with reimbursements, per-child cap and split with other parent', () => {
    const claim = {
      adoptions: [
        child({ expenses: '25000.00', reimbursed: '3000.00', claimedByOtherParent: '5000.00' }),
        child({ expenses: '12000.00', reimbursed: '2000.00', claimedByOtherParent: '4000.00' }),
      ],
    };
    const { result } = estimate(claim);
    expect(money(result, 'T1', '31300')).toBe('$20,580.00');
    expect(money(result, 'T1', '42000')).toBe('$2,657.37');
    expect(money(result, 'SK428', '82')).toBe('$3,916.59');
    expect(outcome(claim)).toBe('refund $2,426.04');
  });

  test.each([
    ['0.01', '0.00', '0.00', '$0.01'],
    ['19579.99', '0.00', '0.00', '$19,579.99'],
    ['19580.00', '0.00', '0.00', '$19,580.00'],
    ['19580.01', '0.00', '0.00', '$19,580.00'],
    // Reimbursements are subtracted before the $19,580 cap: 22,000 - 4,000 = 18,000 (< 19,580).
    ['22000.00', '4000.00', '0.00', '$18,000.00'],
    // Expenses > 0 netting to $0.00 still writes T1 line 31300 as $0.00.
    ['5000.00', '5000.00', '0.00', '$0.00'],
    ['10000.00', '0.00', '10000.00', '$0.00'],
    ['25000.00', '0.00', '19580.00', '$0.00'],
  ])('one child: expenses %s, reimbursed %s, other %s -> %s', (expenses, reimbursed, claimedByOtherParent, expected) => {
    const { result } = estimate({ adoptions: [child({ expenses, reimbursed, claimedByOtherParent })] });
    expect(money(result, 'T1', '31300')).toBe(expected);
  });

  test('non-refundable at low income', () => {
    expect(outcome({ adoptions: [child({ expenses: '19580.00' })] }, LOW)).toBe('refund $500.00');
  });

  test('finalizedIn2025 false gives a reason and no number when expenses are above zero, naming each child that failed', () => {
    const answer = calculateReturn(entries({
      adoptions: [child(), child({ expenses: '0.01', finalizedIn2025: false })],
    }), rateFiles);
    expect(answer).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'ADOPTION_CONDITIONS_NOT_MET', field: 'adoptions[1].finalizedIn2025' })],
    });
  });

  test('questions state every adoption amount rule and condition in full', () => {
    expect(ADOPTION_EXPENSES_QUESTION).toBe(
      'For each eligible child, enter the total eligible adoption expenses across both parents for the entire adoption period, even if the adoption took more than one year.',
    );
    expect(ADOPTION_REIMBURSED_QUESTION).toBe([
      'Enter the total reimbursements or other forms of assistance that you or anyone else received, or is entitled to receive, for this child\'s adoption expenses.',
      'This cannot be more than the total eligible expenses for the child.',
      'Enter "0.00" if there were none.',
    ].join(' '));
    expect(ADOPTION_CLAIMED_BY_OTHER_PARENT_QUESTION).toBe([
      'Enter the amount claimed by the other parent on line 31300 for this child.',
      'The combined claim for the child cannot be more than the lesser of the net eligible expenses (expenses minus reimbursements) and $19,580.00.',
      'Enter "0.00" if no one else is claiming an amount for this child.',
    ].join(' '));
    expect(ADOPTION_CONDITIONS_QUESTION).toBe([
      'Answer yes only if all of this is true for this child.',
      'You adopted this child, and the child was under 18 years of age when the adoption order was issued or recognized by a government in Canada.',
      'The adoption period ended in 2025.',
      'The adoption period ends on the later of when an adoption order is issued or recognized by a government in Canada and when the child first starts to live permanently with you.',
      'The expenses were incurred during the adoption period, starting on the earliest of when an application was made to register with a provincial or territorial ministry responsible for adoption or an adoption agency licensed by a provincial or territorial government, or when an application related to the adoption was made to a Canadian court.',
      'The expenses are eligible adoption expenses related to the child: fees paid to an adoption agency licensed by a provincial or territorial government, court costs and legal and administrative expenses related to an adoption order for the child, reasonable and necessary travel and living expenses of the child and the adoptive parents, document translation fees, mandatory fees paid to a foreign institution, mandatory expenses paid for the child\'s immigration, or other reasonable expenses related to the adoption required by a provincial or territorial government or a licensed adoption agency.',
    ].join(' '));
  });
});

describe('combined credits, top-up tax credit and minimum tax', () => {
  // All three combined: 33500 = 21,380.75 + 10,000 + 20,000 + 39,160 = 90,540.75.
  // 33800 = 14.5% x 90,540.75 = 13,128.41. Top-up: 3.45% x (13,128.41 - 8,319.38) = 3.45% x 4,809.03 = 165.91.
  // 35000 = 13,294.32 -> 42000 = 0.00. SK428 82 = 2,341.59. Refund = 9,000.00 - 2,341.59 = 6,658.41.
  test('large combined claims reach T1 line 34990 top-up tax credit', () => {
    const claim = {
      ...buyers(),
      ...access({ expenses: '20000.00', claimedByOthers: '0.00' }),
      adoptions: [child({ expenses: '19580.00' }), child({ expenses: '19580.00' })],
    };
    const { result } = estimate(claim);
    expect(money(result, 'T1', '33500')).toBe('$90,540.75');
    expect(money(result, 'T1', '33800')).toBe('$13,128.41');
    expect(money(result, 'T1', '34990')).toBe('$165.91');
    expect(money(result, 'T1', '35000')).toBe('$13,294.32');
    expect(money(result, 'T1', '42000')).toBe('$0.00');
    expect(outcome(claim)).toBe('refund $6,658.41');
  });

  // Form T691 Part 1 line 98 allows only 50% of T1 line 33800, while Part 2 line 2 subtracts 100%
  // of T1 line 35000. At $1,000,000 pay and $593,751.16 union dues (CPP/EI exempt):
  // T = 406,248.84, 33800 = 2,321.31, 42000 = 106,514.04, T691 row 103 = 106,514.04 (AMT = 0).
  // Adding $100.00 to any federal credit raises 33800 by $14.50, lowering 42000 by $14.50 and T691
  // row 103 by only $7.25, so AMT becomes $7.25 > 0 and the return is refused.
  const amtEdgeSlip = {
    box14: '1000000.00', box16: null, box16A: null, box18: null, box22: null,
    box24: '0.00', box26: '0.00', box44: '593751.16',
  };

  test('baseline at AMT edge is an estimate, and Saskatchewan-only home buyers stays an estimate', () => {
    expect(calculateReturn(entries({}, amtEdgeSlip), rateFiles).status).toBe('estimate');
    expect(calculateReturn(entries(buyers({ federal: '0.00', saskatchewan: '15000.00' }), amtEdgeSlip), rateFiles).status)
      .toBe('estimate');
  });

  test.each<[string, Loose]>([
    ['T1 31270 (home buyers)', buyers({ federal: '100.00', saskatchewan: '0.00' })],
    ['T1 31285 (home accessibility)', access({ expenses: '100.00' })],
    ['T1 31300 (adoption)', { adoptions: [child({ expenses: '100.00' })] }],
  ])('%s pushes a borderline return into minimum tax and is refused', (_name, claim) => {
    expect(calculateReturn(entries(claim, amtEdgeSlip), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [{
        code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
        message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
      }],
    });
  });
});

describe('blank and zero entries', () => {
  const NEW_LINES: readonly (readonly [FormId, string])[] = [
    ['T1', '31270'], ['T1', '31285'], ['T1', '31300'], ['SK428', '58357'],
  ];

  test.each<[string, Loose]>([
    ['none', {}],
    ['homeBuyers zero with both conditions true', buyers({ federal: '0.00', saskatchewan: '0.00' })],
    ['homeBuyers zero with both conditions false',
      buyers({ federal: '0.00', saskatchewan: '0.00', meetsFederalConditions: false, meetsSaskatchewanConditions: false })],
    ['homeAccessibility zero expenses', access({ expenses: '0.00', claimedByOthers: '0.00' })],
    ['homeAccessibility zero expenses with conditions false',
      access({ expenses: '0.00', claimedByOthers: '0.00', meetsConditions: false })],
    ['adoptions with zero-expense child', { adoptions: [child({ expenses: '0.00' })] }],
    ['adoptions with zero-expense child and finalizedIn2025 false',
      { adoptions: [child({ expenses: '0.00', finalizedIn2025: false })] }],
  ])('%s leaves every new line and worksheet row blank', (_name, claim) => {
    const { result } = estimate(claim);
    for (const [form, line] of NEW_LINES) expect(find(result, form, line), `${form} ${line}`).toBeUndefined();
    expect(accessRows(result)).toEqual({});
    expect(outcome(claim)).toBe('balanceOwing $558.06');
  });
});

describe('labels, workings and sources for every new line and wording branch', () => {
  const basis = (line: ResultLine): string => line.basis.map(source => {
    if (source.kind === 'rate') return `${source.jurisdiction}:${source.id}`;
    if (source.kind === 'input') return source.name;
    return `${source.ref.form}${source.ref.part === undefined ? '' : ` ${source.ref.part}`} ${source.ref.line}`;
  }).join(', ');
  const shown = (result: Result, form: FormId, line: string, part?: string) => {
    const found = find(result, form, line, part)!;
    return [found.label, found.working, basis(found)];
  };

  test('home buyers: full amount and split share branches', () => {
    const full = estimate(buyers()).result;
    expect(shown(full, 'T1', '31270')).toEqual([
      'Home buyers\' amount', 'Claim $10,000.00', 'homeBuyers.federal, federal:homeBuyersAmountMax',
    ]);
    expect(shown(full, 'SK428', '58357')).toEqual([
      'First-time home buyers\' amount', 'Claim $15,000.00', 'homeBuyers.saskatchewan, saskatchewan:firstTimeHomeBuyersAmountMax',
    ]);

    const split = estimate(buyers({ federal: '4000.00', saskatchewan: '7500.00' })).result;
    expect(shown(split, 'T1', '31270')).toEqual([
      'Home buyers\' amount', 'Your claimed share of $4,000.00 (maximum $10,000.00)',
      'homeBuyers.federal, federal:homeBuyersAmountMax',
    ]);
    expect(shown(split, 'SK428', '58357')).toEqual([
      'First-time home buyers\' amount', 'Your claimed share of $7,500.00 (maximum $15,000.00)',
      'homeBuyers.saskatchewan, saskatchewan:firstTimeHomeBuyersAmountMax',
    ]);
  });

  test('home accessibility: all four worksheet rows and T1 31285', () => {
    const { result } = estimate(access({ expenses: '25000.00', claimedByOthers: '6000.00' }));
    const part = 'Line 31285 worksheet';
    expect(shown(result, '5000-D1', '1', part)).toEqual([
      'Total eligible expenses', 'Your eligible home accessibility expenses for 2025', 'homeAccessibility.expenses',
    ]);
    expect(shown(result, '5000-D1', '2', part)).toEqual([
      'Enter whichever is less: amount from line 1 or $20,000.', 'Lesser of $25,000.00 and $20,000.00',
      '5000-D1 Line 31285 worksheet 1, federal:homeAccessibilityExpensesMax',
    ]);
    expect(shown(result, '5000-D1', '3', part)).toEqual([
      'Enter the amount claimed by other qualifying individuals and eligible individuals living in the same eligible dwelling from line 31285 of their return.',
      'Amount claimed by others for the same dwelling', 'homeAccessibility.claimedByOthers',
    ]);
    expect(shown(result, '5000-D1', '4', part)).toEqual([
      'Home accessibility expenses', '$20,000.00 minus $6,000.00',
      '5000-D1 Line 31285 worksheet 2, 5000-D1 Line 31285 worksheet 3',
    ]);
    expect(shown(result, 'T1', '31285')).toEqual([
      'Home accessibility expenses (use Federal Worksheet)', '5000-D1, Line 31285 worksheet, line 4',
      '5000-D1 Line 31285 worksheet 4',
    ]);
  });

  test('adoption expenses: every single-child and multi-child wording branch', () => {
    const plain = estimate({ adoptions: [child({ expenses: '8000.00' })] }).result;
    expect(shown(plain, 'T1', '31300')).toEqual([
      'Adoption expenses', '$8,000.00',
      'adoptions[0].expenses, adoptions[0].reimbursed, adoptions[0].claimedByOtherParent, federal:adoptionExpensesMaxPerChild',
    ]);

    const reimbursed = estimate({ adoptions: [child({ expenses: '10000.00', reimbursed: '2000.00' })] }).result;
    expect(shown(reimbursed, 'T1', '31300')[1]).toBe('$10,000.00 minus $2,000.00 reimbursed = $8,000.00');

    const capped = estimate({ adoptions: [child({ expenses: '25000.00' })] }).result;
    expect(shown(capped, 'T1', '31300')[1]).toBe('$25,000.00, limited to $19,580.00');

    const shared = estimate({ adoptions: [child({ expenses: '10000.00', claimedByOtherParent: '4000.00' })] }).result;
    expect(shown(shared, 'T1', '31300')[1]).toBe('$10,000.00, minus $4,000.00 claimed by other parent = $6,000.00');

    const multi = estimate({
      adoptions: [
        child({ expenses: '25000.00', reimbursed: '3000.00', claimedByOtherParent: '5000.00' }),
        child({ expenses: '8000.00' }),
      ],
    }).result;
    expect(shown(multi, 'T1', '31300')).toEqual([
      'Adoption expenses',
      'Child 1: $25,000.00 minus $3,000.00 reimbursed = $22,000.00, limited to $19,580.00, minus $5,000.00 claimed by other parent = $14,580.00; Child 2: $8,000.00 (total $22,580.00)',
      'adoptions[0].expenses, adoptions[0].reimbursed, adoptions[0].claimedByOtherParent, adoptions[1].expenses, adoptions[1].reimbursed, adoptions[1].claimedByOtherParent, federal:adoptionExpensesMaxPerChild',
    ]);
  });
});

describe('wrong entries and privacy', () => {
  const problems = (raw: unknown): string[] => {
    const answer = calculateReturn(raw, rateFiles);
    if (answer.status !== 'invalid') throw new Error(`expected invalid, got ${answer.status}`);
    return answer.problems.map(problem => problem.field);
  };

  test.each(['homeBuyers', 'homeAccessibility', 'adoptions'])('a missing %s entry is not the same as none', name => {
    const raw = entries({});
    delete raw[name];
    expect(problems(raw)).toEqual([name]);
  });

  test.each<[string, Loose, string[]]>([
    ['homeBuyers not a group', { homeBuyers: 'none' }, ['homeBuyers']],
    ['homeBuyers federal above $10,000', buyers({ federal: '10000.01' }), ['homeBuyers.federal']],
    ['homeBuyers SK above $15,000', buyers({ saskatchewan: '15000.01' }), ['homeBuyers.saskatchewan']],
    ['homeBuyers both above maximum', buyers({ federal: '10000.01', saskatchewan: '15000.01' }),
      ['homeBuyers.federal', 'homeBuyers.saskatchewan']],
    ['homeBuyers negative', buyers({ federal: '-1.00' }), ['homeBuyers.federal']],
    ['homeBuyers blank field', buyers({ saskatchewan: null }), ['homeBuyers.saskatchewan']],
    ['homeBuyers boolean as text', buyers({ meetsFederalConditions: 'yes' }), ['homeBuyers.meetsFederalConditions']],
    ['homeAccessibility not a group', { homeAccessibility: [] }, ['homeAccessibility']],
    ['homeAccessibility claimedByOthers above expenses (under $20k)',
      access({ expenses: '5000.00', claimedByOthers: '5000.01' }), ['homeAccessibility.claimedByOthers']],
    ['homeAccessibility claimedByOthers above $20k (when expenses > $20k)',
      access({ expenses: '30000.00', claimedByOthers: '20000.01' }), ['homeAccessibility.claimedByOthers']],
    ['homeAccessibility zero expenses with non-zero claimedByOthers',
      access({ expenses: '0.00', claimedByOthers: '0.01' }), ['homeAccessibility.claimedByOthers']],
    ['homeAccessibility negative expenses', access({ expenses: '-1.00' }), ['homeAccessibility.expenses']],
    ['homeAccessibility unanswered conditions', { homeAccessibility: { expenses: '100.00', claimedByOthers: '0.00' } },
      ['homeAccessibility.meetsConditions']],
    ['adoptions null instead of list', { adoptions: null }, ['adoptions']],
    ['adoptions child not a group', { adoptions: ['child'] }, ['adoptions[0]']],
    ['adoptions reimbursed above expenses', { adoptions: [child({ expenses: '5000.00', reimbursed: '5000.01' })] },
      ['adoptions[0].reimbursed']],
    ['adoptions other parent above net (under $19,580)',
      { adoptions: [child({ expenses: '10000.00', reimbursed: '2000.00', claimedByOtherParent: '8000.01' })] },
      ['adoptions[0].claimedByOtherParent']],
    ['adoptions other parent above $19,580 (when net > $19,580)',
      { adoptions: [child({ expenses: '30000.00', reimbursed: '0.00', claimedByOtherParent: '19580.01' })] },
      ['adoptions[0].claimedByOtherParent']],
    ['adoptions negative reimbursed', { adoptions: [child({ reimbursed: '-0.01' })] }, ['adoptions[0].reimbursed']],
    ['adoptions unanswered finalizedIn2025',
      { adoptions: [{ expenses: '100.00', reimbursed: '0.00', claimedByOtherParent: '0.00' }] },
      ['adoptions[0].finalizedIn2025']],
  ])('%s', (_name, claim, fields) => {
    expect(problems(entries(claim))).toEqual(fields);
  });

  test('sparse hole in adoptions list is invalid', () => {
    const list = [child()];
    list.length = 2;
    expect(problems(entries({ adoptions: list }))).toEqual(['adoptions[1]']);
  });

  test('2025 maximums are not applied to another tax year', () => {
    const answer = calculateReturn(entries({
      ...buyers({ federal: '99999.00', saskatchewan: '99999.00' }),
      ...access({ expenses: '5000.00', claimedByOthers: '99999.00' }),
      adoptions: [child({ expenses: '5000.00', reimbursed: '99999.00', claimedByOtherParent: '99999.00' })],
    }, {}, { taxYear: 2026 }), rateFiles);
    expect(answer).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'TAX_YEAR_NOT_COVERED', field: 'taxYear' })],
    });
  });

  // Made-up personal text in a field name or value must never appear in any message.
  const marker = 'Zzyzx Invented Person 000 000 000';
  test.each<[string, Loose]>([
    ['homeBuyers value', buyers({ federal: marker, saskatchewan: marker, meetsFederalConditions: marker })],
    ['homeBuyers unknown field', buyers({ [marker]: marker })],
    ['homeAccessibility value', access({ expenses: marker, claimedByOthers: marker, meetsConditions: marker })],
    ['homeAccessibility unknown field', access({ [marker]: marker })],
    ['adoptions value', { adoptions: [child({ expenses: marker, reimbursed: marker, claimedByOtherParent: marker, finalizedIn2025: marker })] }],
    ['adoptions unknown field', { adoptions: [child({ [marker]: marker })] }],
  ])('personal text in %s is never repeated back', (_name, claim) => {
    const answer = calculateReturn(entries(claim), rateFiles);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('Zzyzx');
  });
});
