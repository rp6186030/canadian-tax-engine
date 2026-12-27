// 2025 Canadian pension slips. The printed labels and exceptions are indexed in REPORT.md.
import { parseDollars, ZERO } from '../../engine/money';
import { activity, dollars } from './entries';
import { needsCppElection, CPP_ELECTION_QUESTION } from '../../engine/input/sections/seniors';
import { SPOUSAL_PLAN_QUESTIONS } from '../../engine/input/sections/spousalPlan';
import { AWARD_CONDITIONS, BOX018_QUESTION, OTHER_BOXES } from '../../engine/input/sections/t4a';
import { OTHER_AMOUNTS, WITHDRAWAL_CONDITIONS } from '../../engine/input/sections/t4rsp';
import type { TaxInput } from '../../engine/input/types';
import type { Control, Draft } from './answers';

export const pensionSteps = {
  t4aOas: 'T4A(OAS) · Old Age Security', t4aP: 'T4A(P) · CPP benefits', cppElection: 'CPP contributions at work',
  t4aSlips: 'T4A · Pension, awards and other income', t4rifSlips: 'T4RIF · Retirement income',
  foreignPensions: 'Foreign pensions and U.S. Social Security',
  t4rspSlips: 'T4RSP · RRSP income', scholarships: 'Scholarships and bursaries',
};
export type PensionStep = keyof typeof pensionSteps;
export const isPension = (id: string): id is PensionStep => Object.hasOwn(pensionSteps, id);
// Ask the shared death question once, after the final relevant slip.
const lists = ['t4rspSlips','t4rifSlips','t4aSlips'] as const;
export type PensionList = typeof lists[number];
export const isPensionRows = (id: string): id is PensionList | 'foreignPensions' => id === 'foreignPensions' || isPensionList(id);
export const isPensionList = (id: string): id is PensionList => lists.some(key => key === id);
export type Paper = PensionList | 't4aP' | 't4aOas';
export const isPaper = (id: string): id is Paper => isPensionList(id) || id === 't4aP' || id === 't4aOas';
// The released pension page confirmed these boxes before it collected disability months.
const cppPaper = {
  common: { box20: 'Taxable CPP benefits', box14: 'Retirement benefit', box22: 'Income tax deducted' },
  more: { box15: 'Survivor benefit', box16: 'Disability benefit', box19: 'Post-retirement benefit' },
  stops: '17 Child benefit · 18 Death benefit',
  help: 'Copy box 20 as printed. It already includes the other benefits. Leave out your SIN and benefit number. You may need the dates and month counts later if you worked in 2025. Report child or death benefits below.',
};
export const papers: Record<Paper, {
  common: Record<string,string>; more: Record<string,string>; stops: string; help: string;
}> = {
  t4aOas: {
    common: { box18: 'Taxable pension paid', box22: 'Income tax deducted', box21: 'Net supplements paid' },
    more: { box20: 'Overpayment recovered', box23: 'Quebec income tax deducted' },
    stops: 'Check for a payment for an earlier year or an amount you could not enter.',
    help: 'Copy box 18, even if box 19 is different. Leave out boxes 12, 13 and 19. Copy any minus sign. Keep Quebec income tax in box 23 separate from box 22.',
  },
  t4aP: {
    ...cppPaper,
    more: { ...cppPaper.more, box21: 'Number of months – disability' },
  },
  t4aSlips: {
    common: { box016: 'Pension or superannuation', box022: 'Income tax deducted', box018: 'Lump-sum payments', box024: 'Annuities' },
    more: { box028: 'Other income', box042: 'RESP educational assistance payments',
      box105: 'Scholarships, fellowships, bursaries, and artists’ project grants', box116: 'Medical travel assistance',
      box124: 'Board and lodging at special work sites',
      box130: 'Apprenticeship Incentive Grant, Apprenticeship Incentive Grant for Women or Apprenticeship Completion Grant',
      box131: 'Registered disability savings plan' },
    stops: '020 Self-employed commissions · 048 Fees for services. Check each code on page 2 of your slip against the question below.',
    help: 'Check the codes under Other information too. Leave out your SIN and account numbers.',
  },
  t4rifSlips: {
    common: { box16: 'Taxable amounts', box28: 'Income tax deducted' },
    more: { box22: 'Other income or deductions', box24: 'Excess amount' },
    stops: '18 Deceased · 20 Deregistration · 22 in brackets (deduction) · 30 Date of death · 36 Tax-paid amount',
    help: 'Copy box 16 as printed. It already includes box 24. Leave out all identifying numbers. Report any exceptions in Last checks.',
  },
  t4rspSlips: {
    common: { box22: 'Withdrawal and commutation payments', box30: 'Income tax deducted', box16: 'Annuity payments' },
    more: { box25: 'LLP withdrawal', box26: 'Amounts deemed received on deregistration',
      box27: 'HBP withdrawal', box28: 'Other income or deductions' },
    stops: '18 Refund of premiums · 20 Refund of unused contributions · 28 in brackets (deduction) · 34 Amounts deemed received on death · 40 Tax-paid amount',
    help: 'Leave out all identifying numbers. For box 28, copy income only. Check the other amounts below.',
  },
};
// T4A (25), page 2. The live other-box question gives the exceptions.
export const otherCodes = [
  '030 Patronage allocations · 032 Registered pension plan contributions (past service), including 126 and 162 · 034 Pension adjustment',
  '040 RESP accumulated income payments, including 122 · 046 Charitable donations',
  '102 Lump-sum payments for non-resident services transferred under paragraph 60(j) · 104 Research grants · 106 Death benefits · 107 Payments from a wage-loss replacement plan',
  '109 Periodic payments from an unregistered plan · 110 Lump-sum payments accrued to December 31, 1971',
  '117 Loan benefits · 118 Medical premium benefits · 119 Premiums paid to a group term life insurance plan',
  '123 Payments from a revoked DPSP · 125 Disability benefits paid out of a superannuation or pension plan',
  '127 Veterans’ benefits · 128 Veterans’ benefits eligible for pension splitting · 129 Tax deferred cooperative share',
  '132 Wage Earner Protection Program · 133 Variable pension benefits · 134 Taxable TFSA or FHSA amount for a qualified donee',
  '136 Parents of Murdered or Missing Children/Parents of Young Victims of Crimes',
  '144, 146, 148 and 195 Indian Act exempt income (other, pension, lump-sum and PRPP payments)',
  '150 Labour Adjustment Benefits Act and Appropriation Acts · 152 SUBP qualified under the Income Tax Act · 154 Cash award or prize from payer · 156 Bankruptcy settlement',
  '194 PRPP payments · 196 Tuition assistance for adult basic education',
  '197 CERB · 198 and 199 CESB · 200 Provincial or territorial COVID-19 assistance · 201 Repayment of COVID-19 assistance · 202 CRB · 203 CRSB · 204 CRCB · 211 CWLB',
];
export const death = { box18: 'Death benefit' };
export const business = { box020: 'Self-employed commissions', box048: 'Fees for services' };
export const awardAmounts = {
  fullTimeExempt: 'Full-time awards for qualifying enrolment', partTimeAwards: 'Part-time awards for qualifying enrolment',
  partTimeCosts: 'Eligible part-time tuition and materials',
};
export const program = 'Do you want to enter full-time or part-time award amounts for the scholarship exemption?';
export const marked = 'Is any of these slips marked amended or cancelled?';
export const statuses = {
  none: 'No election', electedBefore2025: 'An earlier election stayed in effect',
  electedIn2025: 'I stopped contributions in 2025', revokedIn2025: 'I restarted contributions in 2025',
};
export const typeName = (id: Paper) => pensionSteps[id].split(' · ')[0]!;
export const latestCopy = 'I entered each valid 2025 slip once. I used one copy if I received the same slip on paper and online. I left out cancelled slips and used the latest valid copy of each amended slip.';
export const exceptions = { t4aOas: 'oldAgeSecurity', t4aP: 'cppBenefits' } as const;
export const noWork = 'The CPP election page is for people who worked. You have not selected any work. Add your work income or untick CPP election if you chose it by mistake.';
export const copied = 'I checked all the box groups and entered every amount this page asks for. I checked the boxes BrightTax can’t use too.';
export const singleCopy = (id: Paper) => 'I have only one valid 2025 ' + typeName(id) + ' slip.';
export const boxNames = (id: Paper) => ({ ...papers[id].common, ...papers[id].more, ...id === 't4aSlips' && business, ...id === 't4aP' && death });
export function prefixes(d: Draft, id: Paper | 'foreignPensions') {
  return isPensionRows(id) ? Array.from({ length: d.counts[id] ?? 0 }, (_, i) => id + '.' + i + '.') : [id + '.'];
}

// Only presence is relevant to routing. The money reader checks the actual entry.
export const present = (value?: string) => !!value && /[1-9]/.test(value);
export function rolloverBoxes(d: Draft, chosen: readonly string[] = d.selected) {
  return (['t4rspSlips','t4rifSlips'] as const).flatMap(id => {
    const box = id === 't4rspSlips' ? '28' : '22';
    if (!chosen.includes(id)) return [];
    return prefixes(d,id).flatMap((at,i) => {
      const value = d.values[at + 'box' + box];
      return value && present(value) && !value.includes('-') ? [typeName(id) + ' box ' + box + ' on slip ' + (i+1)] : [];
    });
  });
}
export const changeMonth = (v?: string) => v === 'electedIn2025' || v === 'revokedIn2025';
export function awards(d: Draft) {
  return d.selected.includes('t4aSlips') && prefixes(d,'t4aSlips').some(at => present(d.values[at + 'box105']));
}
export function election(d: Draft) {
  if (!d.selected.includes('t4aP')) return false;
  const v = d.values;
  // As in the T4 reader, blank CPP deductions count as zero. A blank
  // pensionable earnings box stays distinct from a printed zero.
  const money = (key: string) => {
    const amount = dollars(v[key] ?? '');
    return amount ? parseDollars(amount) : null;
  };
  const input: Pick<TaxInput,'birthYear'|'t5013Slips'|'selfEmployment'|'farming'> & {
    t4aP: Pick<NonNullable<TaxInput['t4aP']>,'box14'|'box16'>;
    t4Slips: readonly Pick<TaxInput['t4Slips'][number],'box14'|'box16'|'box16A'|'box26'>[];
  } = {
    birthYear: Number(v.birthYear), t4aP: { box14: money('t4aP.box14'), box16: money('t4aP.box16') },
    t5013Slips: [], selfEmployment: activity(d), farming: null,
    t4Slips: Array.from({ length: d.selected.includes('t4Slips') ? d.counts.t4Slips ?? 0 : 0 }, (_, i) => {
      const at = 't4Slips.' + i + '.';
      return { box14: money(at + 'box14') ?? ZERO, box26: money(at + 'box26'),
        box16: money(at + 'box16') ?? ZERO, box16A: money(at + 'box16A') ?? ZERO };
    }),
  };
  return needsCppElection(input as TaxInput);
}

export function pensionDraft(d: Draft): Draft {
  const selected: Draft['selected'] = d.selected.filter(id => id !== 'cppElection');
  if (awards(d) && !selected.includes('scholarships')) selected.push('scholarships');
  if (election(d)) selected.push('cppElection');
  for (const id of selected) if (isPaper(id)) for (const at of prefixes(d,id)) {
    if (!paperReviewed(d,id,at)) continue;
    for (const key of paperFields(d,id,at)) d.values[at + key] ??= '';
  }
  if (selected.includes('foreignPensions')) for (const at of prefixes(d,'foreignPensions')) d.values[at + 'taxPaid'] ??= '';
  if (selected.includes('cppElection') && !changeMonth(d.values['cppElection.status'])) d.values['cppElection.month'] = '';
  return { ...d, selected };
}

export const deathOwner = ({selected}: {selected:readonly string[]}) => lists.find(id => selected.includes(id));
export function paperSignature(id: Paper) {
  return JSON.stringify([papers[id], copied,
    id === 't4aSlips' && [business, otherCodes, OTHER_BOXES, BOX018_QUESTION],
    id === 't4aP' && death,
    id === 't4rifSlips' && [SPOUSAL_PLAN_QUESTIONS.spousal, SPOUSAL_PLAN_QUESTIONS.box24],
    id === 't4rspSlips' && [SPOUSAL_PLAN_QUESTIONS.spousal, OTHER_AMOUNTS, WITHDRAWAL_CONDITIONS]]);
}
const cppBeforeMonths = JSON.stringify([cppPaper, copied, false, death, false, false]);
function previouslyReviewedCpp(d: Draft, id: Paper, at: string) {
  return id === 't4aP' && d.values[at + 'reviewed'] === cppBeforeMonths && !d.values[at + 'box21'];
}
export function paperReviewed(d: Draft, id: Paper, at: string) {
  return d.values[at + 'reviewed'] === paperSignature(id) || previouslyReviewedCpp(d,id,at);
}
function paperFields(d: Draft, id: Paper, at: string, supplied = false) {
  const keys = Object.keys(boxNames(id));
  // Keep the old completion signature and send no month count for an old draft.
  return !supplied && previouslyReviewedCpp(d,id,at) ? keys.filter(key => key !== 'box21') : keys;
}
export function rowPrompts(d: Draft, id: Paper, at: string): Record<string,string> {
  if (id === 't4aSlips') return {
    ...(present(d.values[at + 'box018']) && !d.values[at + 'box018']!.includes('-') && { box018Plan: BOX018_QUESTION }), hasOtherBoxes: OTHER_BOXES,
  };
  if (id === 't4rifSlips') return { spousal: SPOUSAL_PLAN_QUESTIONS.spousal };
  if (id !== 't4rspSlips') return {};
  const [intro,...lines] = WITHDRAWAL_CONDITIONS.split('\n');
  const applicable = lines.filter(line => present(d.values[at + 'box' + /box (\d+)/.exec(line)?.[1]]));
  return { spousal: SPOUSAL_PLAN_QUESTIONS.spousal, hasOtherAmounts: OTHER_AMOUNTS,
    meetsConditions: [intro,...(applicable.length ? applicable : ['Boxes 16, 22, 25 and 27 have no amounts to check.'])].join('\n') };
}

export function pensionControls(d: Draft, id: Exclude<PensionStep,'foreignPensions'>, supplied = false): Control[] {
  if (id === 'cppElection') return !supplied && !election(d) ? [{ path: id, group: 'blank' }] : [
    { path: 'cppElection.receivedRetirementPensionAllYear', prompt: CPP_ELECTION_QUESTION },
    { path: 'cppElection.status' }, { path: 'cppElection.month', nullable: !changeMonth(d.values['cppElection.status']) },
  ];
  if (id === 'scholarships') return (!supplied && !awards(d)) || d.values['scholarships.program'] === 'false'
    ? [{ path: id, group: 'blank' }] : [
      ...Object.keys(awardAmounts).map(key => ({ path: id + '.' + key })),
      { path: 'scholarships.meetsConditions', prompt: AWARD_CONDITIONS },
    ];
  return [
    ...isPensionList(id) ? [{ path: id }] : [],
    ...prefixes(d,id).flatMap(at => [
      ...paperFields(d,id,at,supplied).map(key => key === 'box21'
        ? { path: at + key, nullable: true } : { path: at + key }),
      ...Object.entries(rowPrompts(d,id,at)).map(([key,prompt]) => ({ path: at + key, prompt })),
    ]),
  ];
}
