import federal from '../../data/2025/federal.json';
import { DENTAL_CODES, EMPLOYMENT_PROVINCES, OTHER_BOX_QUESTION } from '../../engine/input/sections/t4';
import { T3_OTHER_BOX_QUESTION } from '../../engine/input/sections/t3';
import { T5_OTHER_BOX_QUESTION } from '../../engine/input/sections/t5';
import { T5007_BOX11_QUESTION, T4E_STOPPING_BOXES_QUESTION } from '../../engine/input/sections/eiSocialBenefits';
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
const t3Stops = {
  box22: 'Lump-sum pension income', box24: 'Foreign business income', box30: 'Capital gains eligible for deduction',
  box31: 'Qualifying pension income', box33: 'Foreign business income tax paid', box35: 'Eligible death benefits',
  box37: 'Insurance segregated fund net capital losses', box38: 'Part XII.2 tax credit',
  box40: 'Investment tax credit', box41: 'Investment tax credit', box43: 'Investment tax credit', box45: 'Other credits',
  box46: 'Pension income qualifying for the annuity purchase for a minor',
  box47: 'Retiring allowance qualifying for transfer to an RPP or RRSP', box48: 'Eligible amount of charitable donations',
  box55: 'Capital gains eligible for deduction from dispositions of QFFP', box57: 'Capital gains eligible for deduction from dispositions of QSBCS',
};
const t5Stops = { box17: 'Royalties', box19: 'Accrued income from annuities and life insurance policies' };
const report = 'Report code · O means original, A means amended, C means cancelled';
const codes = ['O','A','C'];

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
    more: [...numbers('14 15 16'), 'foreignCountry', ...numbers('18 21 27 30')], stops: Object.keys(t5Stops),
    labels: { joint, foreignCountry: country, box23: 'Recipient type', box13: 'Interest from Canadian sources',
      ...names(numbers('24 25 26 10 11 12'), [...eligible, ...other]),
      box14: 'Other income from Canadian sources', box15: 'Foreign income', box16: 'Foreign tax paid',
      ...t5Stops, box18: 'Capital gains dividends',
      box21: report, box27: 'Foreign currency', box30: 'Equity linked notes interest' },
    choices: { box23: RECIPIENT_TYPES, box21: codes }, check: flag, prompt: T5_OTHER_BOX_QUESTION.replace('the transit', 'transit').replace('your account', 'account').replace('Also ignore', 'Ignore'),
  },
  t3Slips: {
    common: ['box16','box18','joint','box21','foreignCapitalGains','box26', ...numbers('49 50 51 23 32 39')],
    more: ['box25','box34','foreignCountry','box42'], stops: Object.keys(t3Stops),
    labels: { joint, foreignCountry: country, box16: report, box18: 'Beneficiary code', box21: 'Capital gains',
      foreignCapitalGains: 'Box 21 footnote · taxable foreign capital gains', box26: 'Other income',
      ...names(numbers('49 50 51 23 32 39'), [...eligible, ...other]),
      box25: 'Foreign non-business income', box34: 'Foreign non-business income tax paid',
      box42: 'Amount resulting in cost base adjustment',
      ...t3Stops },
    choices: { box16: codes, box18: RECIPIENT_TYPES }, check: flag, prompt: T3_OTHER_BOX_QUESTION,
  },
  t5007Slips: {
    common: numbers('10 11 13'), more: [], stops: [],
    labels: { box10: 'Workers’ compensation benefits', box11: 'Social assistance payments or provincial or territorial supplements', box13: report },
    choices: { box13: [...codes,'Blank on my slip','Other or unsure'] }, check:'box11NeedsReview', prompt:T5007_BOX11_QUESTION,
  },
  t4eSlips: {
    common: numbers('7 14 15 22'), more: numbers('17 20 23 33 37'), stops: [],
    labels: { box7: 'Repayment rate', box14: 'Total benefits paid', box15: 'Regular and other benefits paid',
      box17: 'Employment benefits and support measures paid', box20: 'Taxable tuition assistance',
      box22: 'Income tax deducted', box23: 'Quebec income tax deducted', box33: 'Payments out of the consolidated revenue fund',
      box37: 'EI maternity and parental benefits payments' },
    choices: { box7: [federal.values.eiNoRepaymentRate.rate, federal.values.eiRepaymentRate.rate] },
    check: 'hasStoppingBoxes', prompt: T4E_STOPPING_BOXES_QUESTION + '\nA printed 0.00 in an amount box does not count as a stopping amount. Still answer Yes for an unknown code or instruction.',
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
  if (id === 't5007Slips') return 'I copied the 2025 amounts and left only empty boxes blank.';
  const stops = spec(id).stops;
  return entered + (id === 't3Slips' ? ' I checked the box 21 footnote.' : '') + (stops.length ? ' I checked boxes ' + stops.map(key => key.slice(3)).join(', ') + ' too.' : '');
}
export const reportBox = (id: SlipId) => id === 't5007Slips' ? 'box13' : id === 't3Slips' ? 'box16' : id === 't5Slips' ? 'box21' : undefined;
export function latest(id: SlipId) {
  if (id === 't5007Slips') return 'I entered each valid 2025 T5007 once. I used one copy if I received the same slip on paper and online. I left out cancelled slips and used the latest valid copy of each amended slip.';
  return 'I entered only the latest valid copy of each ' + id.slice(0,2).toUpperCase() + '. I removed any original that an amended slip replaces.';
}
export function amended(id: SlipId, values: Record<string,string>) {
  if (id === 't5007Slips') return true; // Always check this list, including original copies.
  const code = reportBox(id);
  return !!code && Object.entries(values).some(([key,v]) => key.startsWith(id + '.') && key.endsWith('.' + code) && v === 'A');
}
export function signature(id: SlipId) {
  return JSON.stringify(['opened', id, confirmation(id), fieldsFor(id).map(k => [k, label(id,k), spec(id).choices[k]]),
    id === 't4Slips' && askPremiums]);
}
export const rrsp = {
  unusedContributions: '1 · Unused contributions available to deduct in 2025',
  contributionsMar4ToDec31of2025: '2 · March 4 to December 31, 2025',
  contributionsJan1ToMar2of2026: '3 · January 1 to March 2, 2026',
  deductionLimit: '11 · Your 2025 deduction limit',
  amountToDeduct: '18 · Amount you want to deduct',
};
