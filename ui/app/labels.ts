export const portionPrompt = 'How much of this slip’s box 85 did you pay during your chosen 12 months and can you claim?';
export const askPremiums = 'Do you want to claim the eligible premiums in box 85 as a medical expense?';

export function officialURL(address: string) {
  const url = new URL(address);
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !/^(www\.)?(canada|saskatchewan)\.ca$/.test(url.hostname)) throw Error('Unknown government link.');
  return url.href;
}

export function boxLabel(key: string) {
  if (key === 'portion85') return portionPrompt;
  if (key === 'claim85') return askPremiums;
  const code = key.slice(3);
  const heading = Number(code) >= 30 && !['44','45','46','52','55','56'].includes(code) ? 'Code ' : 'Box ';
  return heading + code + ' · ' + boxes[key];
}

export const yearPages: [string, Record<string,string>, string[]][] = [
  [
    'Work and income',
    {
      t4Slips: 'Have a job?',
      otherEmploymentIncome: 'Get tips or occasional pay?',
      otherDues: 'Pay union or professional dues outside a T4?',
      selfEmployment: 'Run your own business?',
      farming: 'Farm crops or raise livestock?',
      rentalIncome: 'Rent out or sell a rental property?',
      t5013Slips: 'Receive a partnership slip (T5013)?',
      t5Slips: 'Receive a T5 for interest or dividends?',
      t3Slips: 'Receive a T3 from an investment trust?',
      t4aSlips: 'Receive a T4A for a work pension, an award or other income?',
      t4rifSlips: 'Receive a T4RIF for retirement income?',
      t4rspSlips: 'Receive a T4RSP for RRSP income?',
      foreignPensions: 'Receive a foreign pension or U.S. Social Security?',
      t4aP: 'Get CPP benefits?',
      t4aOas: 'Get Old Age Security?',
      t5007Slips: 'Receive a T5007 for workers’ compensation or social assistance?',
      otherInterest: 'Have Canadian interest without a slip, including interest on a tax refund or under $50?',
      dividendsWithoutSlip: 'Receive Canadian dividends without a slip?',
      t4eSlips: 'Get employment insurance?',
    },
    ['Work', 'Savings and investments', 'Business and rental', 'Government benefits'],
  ],
  [
    'Sales, family and expenses',
    {
      investmentExpenses: 'Pay investment fees or interest you want to deduct?',
      taxInstalments: 'Pay income tax by instalments for 2025?',
      homeBuyers: 'Buy your first home?',
      homeSales: 'Sell a home, cottage or land?',
      farmLandSales: 'Sell farm land?',
      capitalGains: 'Sell shares or other investments?',
      businessCca: 'Sell business equipment?',
      farmCca: 'Sell farm machinery, or sell a building or fence with farm land?',
      tuition: 'Go to college or university?',
      studentLoanInterest: 'Pay interest on a student loan?',
      otherDependants: 'Claim care, disability, medical expenses or tuition for another dependant?',
      childCare: 'Pay for child care?',
      disabilityAmount: 'Claim the disability tax credit for yourself?',
      disabilitySupports: 'Pay for disability supports for work, school or research · T929?',
      medicalExpenses: 'Pay for medical care?',
      rdspRepayment: 'Receive, transfer or pay back RDSP income?',
      supportPayments: 'Pay or receive support?',
      donations: 'Give to charity?',
      movingExpenses: 'Move for work?',
      partnerTransfers: 'Check unused child, age, pension, disability, caregiver or tuition amounts from your partner?',
      canadaWorkersBenefit: 'Claim the Canada workers benefit or get an RC210 slip, including your partner’s?',
      benefits: 'Check the Canada Child Benefit or groceries benefit?',
    },
    ['Family', 'Health', 'Home', 'School', 'Giving', 'Past years'],
  ],
];
// CRA RC4120(E) Rev. 25, steps 6a and 6b. See REPORT.md for the source.
export const boxes: Record<string, string> = {
  box10: 'Province of employment',
  box14: 'Employment income',
  box16: 'CPP contributions',
  box16A: 'Second CPP contributions',
  box17: 'QPP contributions',
  box17A: 'Second QPP contributions',
  box18: 'EI premiums',
  box20: 'Registered pension plan contributions',
  box22: 'Income tax deducted',
  box24: 'EI insurable earnings',
  box26: 'CPP/QPP pensionable earnings',
  box28: 'Exempt',
  box29: 'Employment code',
  box30: 'Board and lodging',
  box31: 'Special work site',
  box32: 'Travel in a prescribed zone',
  box33: 'Medical travel assistance',
  box34: 'Personal use of your employer’s vehicle',
  box36: 'Interest-free or low-interest loans',
  box38: 'Security option benefits',
  box39: 'Security option deduction · 110(1)(d)',
  box40: 'Other taxable allowances and benefits',
  box41: 'Security option deduction · 110(1)(d.1)',
  box42: 'Employment commissions',
  box43: 'Canadian Armed Forces and police deduction',
  box44: 'Union dues',
  box45: 'Dental benefits offered by employer',
  box46: 'Charitable donations',
  box52: 'Pension adjustment',
  box55: 'PPIP premiums',
  box56: 'PPIP insurable earnings',
  box66: 'Eligible retiring allowances',
  box67: 'Non-eligible retiring allowances',
  box69: 'Indian Act exemption · non-eligible retiring allowances',
  box71: 'Indian Act exemption · employment income',
  box74: 'Past service through 1989 · while contributing',
  box75: 'Past service through 1989 · while not contributing',
  box77: 'Workers’ compensation repaid to employer',
  box78: 'Fishing · gross income',
  box79: 'Fishing · net partnership amount',
  box80: 'Fishing · shareperson amount',
  box81: 'Agency workers · gross income',
  box82: 'Taxi and other passenger drivers · gross income',
  box83: 'Barbers and hairdressers · gross income',
  box85: 'Employee-paid private health plan premiums',
  box86: 'Security options election',
  box87: 'Emergency services volunteer exemption',
  box88: 'Indian Act exemption · self-employment income',
  box90: 'Security option benefits',
  box91: 'Security option deduction · 110(1)(d)',
  box92: 'Security option deduction · 110(1)(d.1)',
  box94: 'Indian Act exemption · pension plan contributions',
  box95: 'Indian Act exemption · union dues',
};
