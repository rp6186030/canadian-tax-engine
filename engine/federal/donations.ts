// Schedule 9 E (25), pages 1 and 2; T1 label: 5000-R E (25), page 6. Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, subtract, minCents, floorAtZero, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { addLines, federalRates, show, worksheet, type LineAmount } from './worksheet';

export const federalDonations = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const claim = input.donations;
  const payroll = input.t4Slips.flatMap((slip, index) => slip.box46 === ZERO ? [] : [{ amount: slip.box46, input: `t4Slips[${index}].box46` }]);
  if ((claim === null || Object.values(claim).every(amount => amount === ZERO)) && payroll.length === 0) return null;
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  const s = worksheet(draft.taxYear, 'Schedule 9', undefined, draft.lines);
  const entered = (key: keyof NonNullable<typeof claim>, line: string, label: string): LineAmount | null => {
    if (claim === null || claim[key] === ZERO) return null;
    return s.money(line, label, claim[key], 'Eligible amount chosen for 2025', [{ input: `donations.${key}` }]);
  };
  const first = [];
  const charities = claim?.charities ?? ZERO;
  if (charities !== ZERO || payroll.length > 0) {
    first.push(s.money('1', 'Donations made to registered charities, registered Canadian amateur athletic associations, registered journalism organizations and registered housing corporations resident in Canada set up only to provide low-cost housing for the aged',
      add(charities, ...payroll.map(entry => entry.amount)), 'Eligible charities amount plus T4 box 46 donations; do not enter payroll donations twice',
      [...(charities === ZERO ? [] : [{ input: 'donations.charities' }]), ...payroll]));
  }
  const others = [
    entered('governments', '32900', 'Donations made to the Government of Canada or a province or territory, registered municipalities in Canada, or registered municipal or public bodies performing functions of government in Canada'),
    entered('foreignUniversities', '33300', 'Donations made to registered universities outside Canada'),
    entered('unitedNationsAndForeignCharities', '33400', 'Donations made to the United Nations and its agencies, and registered foreign charities that have received a gift from the Government of Canada'),
  ].filter(line => line !== null);
  const parts = [...first, ...others];
  const l5 = parts.length > 0 ? addLines(s, '5', 'Total eligible amount of charitable donations', parts)
    : s.money('5', 'Total eligible amount of charitable donations', ZERO, 'Lines 1 to 4 are blank; only ecological or cultural gifts are claimed', [{ input: 'donations.ecologicalAndCultural' }]);
  const net = draft.get('T1', '23600');
  const a = s.money('A', 'Enter your net income from line 23600 of your return.', net.amount, 'T1 line 23600', [net]);
  const limitRate = rates.rate('donationsNetIncomeLimitRate');
  const l6 = s.money('6', 'Line 6', applyRate(a.amount, limitRate.rate), `${show(a.amount)} times ${limitRate.rate.text}`, [a, limitRate]);
  const l8 = s.money('8', 'Line 6 plus line 7', l6.amount, 'Line 6; line 7 is blank because current-year capital-property gifts are not covered', [l6]);
  const l9 = s.money('9', 'Total charitable donations limit', minCents(a.amount, l8.amount), `Lesser of ${show(a.amount)} and ${show(l8.amount)}`, [a, l8]);
  const l10 = s.money('34000', 'Enter whichever is less: amount from line 5 or line 9.', minCents(l5.amount, l9.amount), `Lesser of ${show(l5.amount)} and ${show(l9.amount)}`, [l5, l9]);
  const l11 = entered('ecologicalAndCultural', '34200', 'Eligible amount of ecological gifts and cultural gifts (see Guide P113)');
  const l12 = addLines(s, '12', 'Line 10 plus line 11', [l10, ...(l11 === null ? [] : [l11])]);
  const firstBand = rates.amount('donationsFirstBand');
  const l13 = s.money('13', 'Enter whichever is less: amount from line 12 or $200.', minCents(l12.amount, firstBand.amount), `Lesser of ${show(l12.amount)} and ${show(firstBand.amount)}`, [l12, firstBand]);
  const l14 = s.money('14', 'Line 12 minus line 13', subtract(l12.amount, l13.amount), `${show(l12.amount)} minus ${show(l13.amount)}`, [l12, l13]);
  const l15 = entered('ecologicalFeb2014To2015', '34210', 'Total ecological gifts made after February 10, 2014, and before 2016 included in the amount on line 11');
  const l16 = s.money('16', 'Line 14 minus line 15 (if negative, enter "0")', floorAtZero(subtract(l14.amount, l15?.amount ?? ZERO)),
    l15 === null ? 'Line 14; line 15 is blank' : `${show(l14.amount)} minus ${show(l15.amount)}, not below zero`, [l14, ...(l15 === null ? [] : [l15])]);
  const taxable = draft.get('T1', '26000');
  const l17 = s.money('17', 'Enter your taxable income from line 26000 of your return.', taxable.amount, 'T1 line 26000', [taxable]);
  const threshold = rates.amount('donationsHighIncomeThreshold');
  const l18 = s.money('18', 'Income threshold', threshold.amount, show(threshold.amount), [threshold]);
  const l19 = s.money('19', 'Line 17 minus line 18 (if negative, enter "0")', floorAtZero(subtract(l17.amount, l18.amount)), `${show(l17.amount)} minus ${show(l18.amount)}, not below zero`, [l17, l18]);
  const e = s.money('E', 'Amount from line 14 of the previous page', l14.amount, 'Schedule 9 line 14', [l14]);
  const f = s.money('F', 'Enter whichever is less: amount from line 16 or line 19.', minCents(l16.amount, l19.amount), `Lesser of ${show(l16.amount)} and ${show(l19.amount)}`, [l16, l19]);
  const times = (line: string, base: LineAmount, id: string) => {
    const rate = rates.rate(id);
    return s.money(line, `Line ${line}`, applyRate(base.amount, rate.rate), `${show(base.amount)} times ${rate.rate.text}`, [base, rate]);
  };
  const l20 = times('20', f, 'donationsHighRate');
  const g = s.money('G', 'Amount E minus amount F', subtract(e.amount, f.amount), `${show(e.amount)} minus ${show(f.amount)}`, [e, f]);
  const l21 = times('21', g, 'donationsMainRate');
  const h = s.money('H', 'Amount from line 13 of the previous page', l13.amount, 'Schedule 9 line 13', [l13]);
  const l22 = times('22', h, 'donationsFirstRate');
  const l23 = addLines(s, '23', 'Allowable donations for 2025', [l20, l21, l22]);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('34900', 'Donations and gifts (complete Schedule 9)', l23.amount, 'Schedule 9 line 23', [l23]);
};
