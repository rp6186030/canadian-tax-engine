// T1163 E (25), pp. 3–5 and RC4060 chapter 3. See docs/agri-programs-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars } from '../../money';
import { reasonAt } from '../section';
import type { Farm } from './farming';
import { deadline, homeStatements, type BusinessSlips } from './selfEmployment';

export const totalA = ['9950', 'Total A: Total of commodity sales and program payments'] as const;
export const totalC = ['9960', 'Total C: Total of commodity purchases and repayment of program benefits'] as const;
export const otherIncome = [
  ['9540', 'Other program payments'], ['9544', 'Business risk management (BRM) and disaster assistance program payments'],
  ['9574', 'Resales, rebates, GST/HST for allowable expenses'],
  ['9575', 'Resales, rebates, GST/HST for non-allowable expenses, and recapture of capital cost allowance (CCA)'],
  ['9601', 'Agricultural contract work'], ['9605', 'Patronage dividends'], ['9607', 'Interest'], ['9610', 'Gravel'],
  ['9611', 'Trucking (farm-related only)'], ['9612', 'Resales of commodities purchased'],
  ['9613', 'Leases (gas, oil well, surface, etc.)'], ['9614', 'Machine rentals'], ['9600', 'Other (specify):'],
] as const;
export const allowable = [
  ['9661', 'Containers and twine'], ['9662', 'Fertilizers and soil supplements'], ['9663', 'Pesticides and chemical treatments'],
  ['9665', 'Insurance premiums (crop or production)'], ['9713', 'Veterinary fees, medicine, and breeding fees'],
  ['9714', 'Minerals and salts'], ['9764', 'Machinery (gasoline, diesel fuel, oil)'], ['9799', 'Electricity'],
  ['9801', 'Freight and shipping'], ['9802', 'Heating fuel'], ['9815', "Arm's length salaries"], ['9822', 'Storage/drying'],
  ['9836', 'Commissions and levies'], ['9953', 'Private insurance premiums for allowable commodities'],
] as const;
export const nonAllowable = [
  ['9760', 'Machinery (repairs, licences, insurance)'], ['9765', 'Machinery lease/rental'], ['9792', 'Advertising and promotion costs'],
  ['9795', 'Building and fence repairs'], ['9796', 'Land clearing and draining'], ['9798', 'Agricultural contract work'],
  ['9804', 'Other insurance premiums'], ['9805', 'Interest (real estate, mortgage, other)'], ['9807', 'Memberships/subscription fees'],
  ['9808', 'Office expenses'], ['9809', 'Legal and accounting fees'], ['9810', 'Property taxes'],
  ['9811', 'Rent (land, buildings, pastures)'], ['9816', "Non-arm's length salaries"], ['9820', 'Small tools'],
  ['9821', 'Soil testing'], ['9823', 'Licences/permits'], ['9824', 'Telephone'], ['9825', 'Quota rental (tobacco, dairy)'],
  ['9826', 'Gravel'], ['9827', 'Purchases of commodities resold'], ['9937', 'Mandatory inventory adjustments – prior year'],
  ['9938', 'Optional inventory adjustments – prior year'], ['9896', 'Other (specify):'],
] as const;

export const agriConditionsReason = reasonAt('farming.meetsConditions', {
  code: 'AGRI_CONDITIONS', cra: 'Forms T1163 and T1175 and Guide RC4060',
  message: 'Check your farm, program payments and costs against Guide RC4060. BrightTax covers one Saskatchewan sole owner with a December 31 year-end. Ask the CRA about any amounts or conditions you cannot confirm.',
});

export const programNote = {
  field: 'farming', code: 'AGRI_PROGRAMS',
  message: `Complete the program sections of T1163. For AgriStability, also send the supplemental form to your provincial administration. BrightTax does not calculate benefits, deposits or fees. Send the forms by ${deadline(federal.values.agriInitialDeadline.date)} to avoid a penalty. The final deadline with a penalty is ${deadline(federal.values.agriFinalDeadline.date)}. These dates do not extend the tax deadlines.`,
};

export const agriHelp = [
  'Use the 2025 lists on pages 100 to 106 of Guide RC4060. Check each code there. If unsure, ask your program office before continuing.',
  '- List each sale and program payment at its full amount on T1163. Include crop insurance, even without an AGR-1. Round each entry to the nearest dollar and copy Total A to 9950.',
  '- For Total C on 9960, include purchases such as seed, feed and livestock. Include costs after the point of sale on 575, such as freight and elevation after delivery. Count them only once.',
  '- Include listed program repayments in Total C under the program code. Check AGR-1 boxes 16 and 17 for insurance proceeds and repayments.',
  '- Put AgriStability payments from box 14, including interim payments and targeted advances, on 9544. Use 9540 for other programs outside the lists and 9544. Put repayments for either line, including negative box 14 amounts, on 9896 as positive costs.',
  '- Leave AgriInvest withdrawals off this form. Enter Fund 2 separately. If box 15 has an amount, answer yes to the other income question and ask the CRA about the debt settlement.',
  '- Both expense lists count for income tax. Include paid AgriStability fees and the administrative cost share on 9807. Use 9815 for unrelated employees and 9816 for relatives.',
  '- Use separate sections for road vehicles, depreciation and home costs. Leave recapture out of 9575 and terminal losses and home costs out of 9896. BrightTax adds them.',
].join('\n');

export function agriConditionsQuestion({ income, expenses, method, inventory, homeOffice }: Omit<Farm, 'meetsConditions'>,
  slips: BusinessSlips) {
  const statements = [
    'I ran one farm for profit in Saskatchewan only. I was its sole owner. My farm year ended on December 31, 2025.',
    'I did not run it through a corporation, partnership or joint venture. I was not a landlord receiving a share of the crop.',
    'I checked the codes and totals on my lists. I included taxable amounts once, even without a slip. I left out loans on unsold crops and sales taxes collected.',
    method === 'cash'
      ? 'I counted income when received and costs when paid. I checked prepaid costs, post-dated cheques and deferred grain tickets. I put any previous 9942 on 9937 and previous 9941 on 9938.'
      : 'I counted income when earned and costs when incurred. I listed any changes in opening and closing stock separately under the commodity codes in Total A.',
    'I used the same method for tax and the programs. If I farmed last year, I kept the same tax method.',
    'I included the market value of any products I normally sell that I traded or gave away. If I farmed as a crop-share tenant, I counted only my share of income and expenses.',
    'I did not defer any livestock sales or compensation for destroyed animals. I had none deferred from earlier years.',
  ];
  if (slips.some(s => s.box048)) statements.push('I counted all T4A box 048 fees before GST/HST as incidental farm work on 9601 or farm trucking on 9611.');
  const incomeChecks: Record<string, string> = {
    '9540': 'I kept payments with a program code and disaster or business risk payments off 9540.',
    '9544': 'I left crop insurance off 9544. I included any AgriStability advances only once.',
    '9601': 'My contract work was part of this farm. I kept machine rentals on 9614.',
    '9605': 'I included only taxable farm patronage dividends. I checked any tax-deferred shares.',
    '9607': 'I included only incidental farm account interest here. I kept it out of other interest income.',
    '9610': 'I checked whether any gravel or soil sales qualify for a depletion allowance. I am not claiming one.',
    '9611': 'Trucking was a side activity of my farm.',
    '9612': 'I included the sales of goods bought for resale here and left them out of Total A.',
    '9613': 'I checked the income part of surface leases. I left out capital payments and checked whether I must report a gain.',
    '9614': 'Renting out machinery was a side activity of my farm.',
    '9600': 'I used 9600 only for other farm income with no separate line. I checked any insurance for damaged or replaced property.',
  };
  for (const [code] of otherIncome) if (income[code] && incomeChecks[code]) statements.push(incomeChecks[code]);
  if (income['9574'] || income['9575']) statements.push('I left out rebates already deducted from an expense or asset cost. I left recapture to BrightTax.');
  if (inventory) statements.push('I valued any stock under Guide RC4060, including any horses or designated cattle.');
  if (Object.keys(expenses).length || homeOffice) statements.push(
    'I claimed reasonable farm costs once, after any GST/HST I claimed back. I left out capital purchases and improvements.',
    'I kept farm machinery separate from road vehicles. I entered only the farm share of expenses outside the vehicle section.',
  );
  const checks: Record<string, string> = {
    '9665': 'I put crop, production and hail insurance premiums here. I used 9953 for any private livestock premiums.',
    '9815': 'I left out my own pay and kept related employees on 9816. I did not claim payroll deductions twice.',
    '9795': 'I left out my own labour, improvements and farmhouse repairs.',
    '9796': 'I checked eligible land work paid for under Guide RC4060. I excluded rented-out land, paved roads and capital equipment.',
    '9798': 'I separated any itemized allowable costs from contract work. I left out custom feeding.',
    '9804': 'I checked the limits for any life or health insurance. I did not also claim these premiums as medical expenses.',
    '9805': 'I excluded principal, vehicle interest and personal borrowing. I checked the vacant land limit and left out interest on money borrowed to pay overdue income taxes.',
    '9807': 'I excluded club dues for dining, recreation or sports.',
    '9808': 'I left out office equipment and furniture.',
    '9809': 'I left out fees for capital purchases and for income tax, CPP or EI objections and appeals.',
    '9810': 'I left out payments on land drainage loans.',
    '9816': 'I kept records of reasonable wages actually paid for necessary work. I left out my own pay and board for relatives.',
    '9820': `Each small tool cost less than ${formatDollars(parseDollars(federal.values.businessCcaToolLimit.amount))}. I did not also claim depreciation on it.`,
    '9824': 'I left out the basic monthly cost of my home phone.',
    '9827': 'I kept purchases for resale out of Total C.',
    '9896': 'I checked the limits on my other expenses. I left home costs and terminal losses to BrightTax.',
  };
  for (const [code] of [...allowable, ...nonAllowable]) if (expenses[code] && checks[code]) statements.push(checks[code]);
  statements.push(...homeStatements(homeOffice, true));
  return ['Are these statements true for your farm? Answer no if any is false or you are unsure.',
    ...statements.map(s => '- ' + s)].join('\n');
}
