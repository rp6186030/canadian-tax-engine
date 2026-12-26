import federal from '../../data/2025/federal.json';
import { DENTAL_CODES, EMPLOYMENT_PROVINCES, OTHER_BOX_QUESTION } from '../../engine/input/sections/t4';
import { T3_OTHER_BOX_QUESTION } from '../../engine/input/sections/t3';
import { T5_OTHER_BOX_QUESTION } from '../../engine/input/sections/t5';
import { T4E_STOPPING_BOXES_QUESTION } from '../../engine/input/sections/eiSocialBenefits';
import { RECIPIENT_TYPES } from '../../engine/input/sections/jointInvestments';
import { askPremiums, boxLabel, boxes } from './labels';

export const exemptions = ['box28.cppQpp', 'box28.ei', 'box28.ppip'];
export const entered = 'I entered every box on this slip that has an amount, a code or a check mark.';
const numbers = (list: string) => list.split(' ').map(n => 'box' + n);
const common = numbers('10 29 14 16 16A 18 20 22 24 26 44');
const more = Object.keys(boxes).filter(k => k !== 'box28' && !common.includes(k))
  .sort((a,b) => a.localeCompare(b, 'en', { numeric: true }));
const joint = 'Is this a joint investment? Code 2 means joint. Answer even if there is no code.';
const country = 'Source country · three capital letters or VARIOUS';
const dividends = (kind: string) => ['Actual amount of ', 'Taxable amount of ', 'Tax credit for '].map(label => label + kind + ' dividends');
const eligible = dividends('eligible');
const other = dividends('other than eligible');
const t3Stops = numbers('22 24 30 31 33 35 37 38 40 41 43 45 46 47 48 55 57');
const t5Stops = numbers('17 19');

interface Slip {
  common: string[];
  more: string[];
  stops: string[];
  labels: Record<string, string>;
  choices: Record<string, readonly string[]>;
  check: string;
  prompt: string;
}
const names = (keys: string[], labels: string[]) => Object.fromEntries(keys.map((k,i) => [k, labels[i]!]));
const flag = 'hasOtherBoxesOrCodes';
export const slips = {
  t4Slips: {
    common, more, stops: [], labels: boxes, choices: { box10: EMPLOYMENT_PROVINCES, box45: DENTAL_CODES },
    check: flag, prompt: OTHER_BOX_QUESTION,
  },
  t5Slips: {
    common: ['box23','joint', ...numbers('13 24 25 26 10 11 12')],
    more: [...numbers('14 15 16'), 'foreignCountry', ...numbers('18 21 27 30')], stops: t5Stops,
    labels: { joint, foreignCountry: country, box23: 'Recipient type', box13: 'Interest from Canadian sources',
      ...names(numbers('24 25 26 10 11 12'), [...eligible, ...other]),
      box14: 'Other income from Canadian sources', box15: 'Foreign income', box16: 'Foreign tax paid',
      box17: 'Royalties from Canadian sources', box18: 'Capital gains dividends', box19: 'Accrued income · annuities',
      box21: 'Report code', box27: 'Foreign currency', box30: 'Equity linked notes interest' },
    choices: { box23: RECIPIENT_TYPES, box21: ['O','A','C'] }, check: flag, prompt: T5_OTHER_BOX_QUESTION,
  },
  t3Slips: {
    common: ['box18','joint','box21','foreignCapitalGains','box26', ...numbers('49 50 51 23 32 39')],
    more: ['box25','box34','foreignCountry','box42'], stops: t3Stops,
    labels: { joint, foreignCountry: country, box18: 'Beneficiary code', box21: 'Capital gains',
      foreignCapitalGains: 'Box 21 footnote · taxable foreign capital gains', box26: 'Other income',
      ...names(numbers('49 50 51 23 32 39'), [...eligible, ...other]),
      box25: 'Foreign non-business income', box34: 'Foreign non-business income tax paid',
      box42: 'Amount resulting in cost base adjustment',
      ...names(t3Stops, ['Lump-sum pension income','Foreign business income','Capital gains eligible for deduction',
        'Qualifying pension income','Foreign business income tax paid','Eligible death benefits',
        'Insurance segregated fund net capital losses','Part XII.2 tax credit',
        'Investment tax credit','Investment tax credit','Investment tax credit','Other credits',
        'Pension income for an annuity purchase for a minor','Retiring allowance transferable to an RPP or RRSP',
        'Eligible amount of charitable donations','Deductible gains on qualified farm or fishing property',
        'Deductible gains on qualified small business corporation shares']) },
    choices: { box18: RECIPIENT_TYPES }, check: flag, prompt: T3_OTHER_BOX_QUESTION,
  },
  t4eSlips: {
    common: numbers('7 14 15 22'), more: numbers('17 20 23 33 37'), stops: [],
    labels: { box7: 'Repayment rate', box14: 'Total benefits paid', box15: 'Regular and other benefits paid',
      box17: 'Employment benefits and support measures paid', box20: 'Taxable tuition assistance',
      box22: 'Income tax deducted', box23: 'Quebec income tax deducted', box33: 'Payments out of the consolidated revenue fund',
      box37: 'EI maternity and parental benefits payments' },
    choices: { box7: [federal.values.eiNoRepaymentRate.rate, federal.values.eiRepaymentRate.rate] },
    check: 'hasStoppingBoxes', prompt: T4E_STOPPING_BOXES_QUESTION,
  },
} satisfies Record<string, Slip>;
export type SlipId = keyof typeof slips;
export const isSlip = (id: string): id is SlipId => Object.hasOwn(slips, id);
export function spec(id: SlipId): Slip { return slips[id]; }
export function fieldsFor(id: SlipId) {
  const { common, more, stops, check } = spec(id);
  return [...common, ...id === 't4Slips' ? exemptions : [], ...more, ...stops, check];
}
export function label(id: SlipId, key: string) {
  if (key === spec(id).check) return spec(id).prompt;
  if (id === 't4Slips') return boxLabel(key.split('.')[0]!);
  return (key.startsWith('box') ? 'Box ' + key.slice(3) + ' · ' : '') + spec(id).labels[key];
}
export function confirmation(id: SlipId) {
  const stops = spec(id).stops;
  return entered + (id === 't3Slips' ? ' I checked the box 21 footnote.' : '') + (stops.length ? ' I checked boxes ' + stops.map(key => key.slice(3)).join(', ') + ' too.' : '');
}
export function signature(id: SlipId) {
  return JSON.stringify([id, confirmation(id), fieldsFor(id).map(k => [k, label(id,k), spec(id).choices[k]]),
    id === 't4Slips' && askPremiums]);
}
export const rrsp = {
  unusedContributions: '1 · Unused contributions available to deduct in 2025',
  contributionsMar4ToDec31of2025: '2 · March 4 to December 31, 2025',
  contributionsJan1ToMar2of2026: '3 · January 1 to March 2, 2026',
  deductionLimit: '11 · Your 2025 deduction limit',
  amountToDeduct: '18 · Amount you want to deduct',
};
