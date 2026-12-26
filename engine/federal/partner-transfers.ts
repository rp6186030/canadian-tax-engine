// Schedule 2 and Schedule SK(S2) (25), checked 2026-12-24. See docs/partner-transfers-2025.md.
import type { AddedLine } from '../added-lines';
import { EntryError } from '../entry-error';
import { seniorBirthYear } from '../input/sections/seniors';
import { add, cents, floorAtZero, multiplyDivide, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import { addLines, ratesFor, show, worksheet, type Rates, type Worksheet } from './worksheet';

const incomeLabel = "Spouse's or common-law partner's taxable income:";
function line7(sheet: Worksheet, income: Cents, rates: Rates, federal: boolean) {
  const threshold = rates.amount('partnerTransferThreshold');
  const sources = [{ input: 'partnerTransfers.taxableIncome' }, threshold];
  if (income <= threshold.amount) return sheet.money('7', incomeLabel, income,
    `Partner’s line 26000 is ${show(threshold.amount)} or less`, sources);

  // Work out the partner's T1 row 76 or SK428 row 8, rounding the tax before dividing.
  const column = rates.bracketFor(federal ? 'federalTaxBrackets' : 'taxBrackets', income);
  const b = column.bracket;
  const tax = add(b.constant, applyRate(subtract(income, b.over), b.rate));
  const divisor = rates.rate('partnerTransferRate');
  const { numerator, denominator, text } = divisor.rate;
  if (BigInt(tax) * denominator + numerator / 2n >= (BigInt(Number.MAX_SAFE_INTEGER) + 1n) * numerator) {
    throw new EntryError('partnerTransfers.taxableIncome', 'The income on line 7 of the transfer schedule is too large. Check your partner’s taxable income.');
  }
  return sheet.money('7', incomeLabel, multiplyDivide(tax, cents(Number(denominator)), cents(Number(numerator))),
    `Partner’s ${federal ? 'T1 line 76' : 'SK428 line 8'} is ${show(b.constant)} plus ${b.rate.text} of (${show(income)} minus ${show(b.over)}). Divide ${show(tax)} by ${text}`,
    [...sources, column, divisor]);
}

const transfer = (region: 'federal' | 'saskatchewan'): AddedLine => (input, files) => draft => {
  const claim = input.partnerTransfers;
  const federal = region === 'federal';
  const form = federal ? 'T1' : 'SK428';
  // Dependant credits and tuition can reach these totals without a partner transfer.
  const tuitionFromChildren = federal ? draft.find('T1', '32400') : null;
  const checkTotal = (transfer: Cents) => {
    const before = draft.get(form, federal ? '101' : '38');
    const interest = draft.find(form, federal ? '31900' : '58520');
    const fees = draft.find(form, federal ? '32300' : '58560');
    if (BigInt(before.amount) + BigInt(tuitionFromChildren?.amount ?? ZERO) + BigInt(interest?.amount ?? ZERO) + BigInt(fees?.amount ?? ZERO)
      + BigInt(transfer) > BigInt(Number.MAX_SAFE_INTEGER)) {
      if (tuitionFromChildren) throw new EntryError('otherDependants', 'The tuition transfers and your other credits make the total too large. Check the amounts.');
      if (!claim) throw new EntryError('studentLoanInterest', 'The interest makes the credit total too large. Check the amount.');
      throw new EntryError('partnerTransfers', 'The transfer and your other credits make the total too large. Check both returns.');
    }
  };
  if (!claim) {
    const familyCredit = input.partner?.caregiver || input.dependentChildren.length || input.otherDependants.some(p => p.care);
    if ((input.studentLoanInterest && familyCredit) || tuitionFromChildren) checkTotal(ZERO);
    return null;
  }
  const line = federal ? '32600' : '58640';
  const rates = ratesFor(region, files[region], draft.taxYear);
  const s = worksheet(draft.taxYear, federal ? 'Schedule 2' : 'Schedule SK(S2)', undefined, draft.lines);
  const amounts = claim[region];
  const entered = (code: string, label: string, key: string, amount: Cents, from: string) =>
    s.money(code, label, amount, `Partner’s ${form} line ${from}`, [{ input: `partnerTransfers.${region}.${key}` }]);

  const children = !federal && claim.saskatchewan.dependentChildren ? [entered('59010',
    'Amount for dependent children born in 2007 or later:', 'dependentChildren', claim.saskatchewan.dependentChildren, '58210')] : [];
  const age = entered(federal ? '35200' : '59020', `Age amount (if your spouse or common-law partner was born in ${seniorBirthYear} or earlier):`,
    'ageAmount', amounts.ageAmount, federal ? '30100' : '58080');
  const caregiver = federal && claim.federal.childCaregiver ? [entered('35300',
    'Canada caregiver amount for infirm children under 18 years of age:', 'childCaregiver', claim.federal.childCaregiver, '30500')] : [];
  const senior = federal ? [] : [entered('59030', 'Senior supplementary amount:', 'seniorSupplementary',
    claim.saskatchewan.seniorSupplementary, '58220')];
  const maximum = rates.amount('pensionIncomeMaximum');
  const pension = s.money(federal ? '35500' : '59050', `Pension income amount: (maximum ${show(maximum.amount).replace(/\.00$/, '')})`,
    amounts.pensionIncomeAmount, `Partner’s ${form} line ${federal ? '31400' : '58360'}`,
    [{ input: `partnerTransfers.${region}.pensionIncomeAmount` }, maximum]);
  const disability = entered(federal ? '35700' : '59070', 'Disability amount:', 'disabilityAmount',
    amounts.disabilityAmount, federal ? '31600' : '58440');
  const tuition = federal ? [s.money('36000', 'Tuition amount:', claim.federal.tuitionTransferred,
    'Current-year amount designated to you on T2202, TL11A or TL11C, up to Schedule 11 line 23',
    [{ input: 'partnerTransfers.federal.tuitionTransferred' }, rates.amount('tuitionTransferMaximum')])] : [];
  const six = addLines(s, '6', 'Add lines 1 to 5.', [...children, age, ...caregiver, ...senior, pension, disability, ...tuition]);
  const seven = line7(s, claim.taxableIncome, rates, federal);
  const copied = (row: string, key: string, amount: Cents, from: string) =>
    entered(row, `Amount from line ${from} of their ${federal ? 'return' : 'Form SK428'}`, key, amount, from);
  const eight = copied('8', 'basicPersonalAmount', amounts.basicPersonalAmount, federal ? '30000' : '58040');
  const nine = federal ? copied('9', 'line96', claim.federal.line96, '96') : copied('9', 'line31', claim.saskatchewan.line31, '31');
  const ten = copied('10', 'tuitionUsed', amounts.tuitionUsed, federal ? '32300' : '58560');
  // S11 rows 11–17 and SK(S11) rows 2–5 limit tuition used to the room after
  // T1 row 101 or SK428 row 38. Count only known credits in those rows. A
  // designation on 36000 is not a credit on the student's own return.
  const priorCredits = federal ? subtract(six.amount, claim.federal.tuitionTransferred) : six.amount;
  const room = floorAtZero(subtract(seven.amount, add(eight.amount, nine.amount)));
  if (ten.amount > floorAtZero(subtract(room, priorCredits))) {
    throw new EntryError(`partnerTransfers.${region}.tuitionUsed`,
      federal ? 'The tuition used exceeds the room on your partner’s Schedule 11. Check line 32300 and the earlier credits.'
        : 'The tuition used exceeds the room on your partner’s Schedule SK(S11). Check line 58560 and the earlier credits.');
  }
  const eleven = addLines(s, '11', 'Add lines 8 to 10.', [eight, nine, ten]);
  const twelve = s.money(federal ? '36100' : '59120', "Spouse's or common-law partner's adjusted taxable income:",
    floorAtZero(subtract(seven.amount, eleven.amount)), `${show(seven.amount)} minus ${show(eleven.amount)}, not below zero`, [seven, eleven]);
  const thirteen = s.money('13', `${federal ? 'Federal' : 'Provincial'} amounts transferred from your spouse or common-law partner`,
    floorAtZero(subtract(six.amount, twelve.amount)), `${show(six.amount)} minus ${show(twelve.amount)}, not below zero`, [six, twelve]);

  checkTotal(thirteen.amount);
  return worksheet(draft.taxYear, form, undefined, draft.lines).money(line,
    `Amounts transferred from your spouse or common-law partner (${federal ? 'complete' : 'attach'} ${s.form})`,
    thirteen.amount, `${s.form}, line 13`, [thirteen]);
};

export const federalPartnerTransfer = transfer('federal');
export const skPartnerTransfer = transfer('saskatchewan');
