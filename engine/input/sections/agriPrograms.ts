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
  message: `Complete the program sections of T1163. For AgriStability, also send the supplemental form to your provincial administration. BrightTax does not calculate benefits, deposits or fees. Send the forms by ${deadline(federal.values.agriInitialDeadline.date)} to avoid a penalty. The final deadline with a penalty is ${deadline(federal.values.agriFinalDeadline.date)}. To qualify for benefits, also file your 2025 return showing the farm by the final deadline. These dates do not extend the tax deadlines.`,
};

export const agriHelp = [
  'Use the 2025 lists on pages 100 to 106 of Guide RC4060. Check each code there. If unsure, ask your program office before continuing.',
  '- List each commodity sale and each payment with a program code at its full amount. Leave out resales and payments on 9540 or 9544. Include crop insurance, even without an AGR-1. Round each entry to the nearest dollar and copy Total A to 9950.',
  '- For Total C on 9960, include purchases such as seed, feed and livestock. Include costs after the point of sale on 575, such as freight and elevation after delivery. Count them only once. Round each entry before adding.',
  "- If you were paid to feed other people's livestock, include that income in Total A under code 243, 246 or 576, not on 9601. Include custom feeding costs in Total C.",
  '- Include listed program repayments in Total C under the program code. Check AGR-1 boxes 16 and 17 for insurance proceeds and repayments.',
  '- Use 9544 for business risk and disaster payments, including AgriStability in AGR-1 box 14, interim payments and targeted advances. Use 9540 for other subsidies with no program code. Put repayments for either line, including negative box 14 amounts, on 9896 as positive costs.',
  '- Leave AgriInvest withdrawals off this form. Enter Fund 2 separately. If box 15 has an amount, answer yes to the other income question and ask the CRA about the debt settlement.',
  '- Both expense lists count for income tax. Include paid AgriStability fees and the administrative cost share on 9807. Use 9815 for unrelated employees and 9816 for related employees, including a spouse or common-law partner.',
  '- Enter other lines in cents. BrightTax rounds them to whole dollars. Use separate sections for road vehicles, depreciation and home costs. Leave recapture out of 9575 and terminal losses and home costs out of 9896. BrightTax adds them.',
].join('\n');

export function agriConditionsQuestion({ income, expenses, method, inventory, homeOffice }: Omit<Farm, 'meetsConditions'>,
  slips: BusinessSlips) {
  const statements = [
    'I ran one farm for profit in Saskatchewan only. I was its sole owner. My farm year ended on December 31, 2025.',
    'I did not run it through a corporation, partnership or joint venture. If I rented out land for a share of the crop, the deal was not a joint venture under Guide RC4060, page 27, and I reported that share separately as rental income.',
    'I am not claiming immediate expensing or depreciation on my home, quota or property under the old Part XVII rules. I entered any building claim under farm depreciation in Class 1, 3, 6 or 8.',
    'I checked any codes and totals on my lists. I included taxable amounts once, even without a slip. I left out loans on unsold crops and sales taxes collected.',
    method === 'cash'
      ? 'I counted income when received and costs when paid. I checked any prepaid costs, post-dated cheques and deferred grain tickets. I put any previous 9942 on 9937 and previous 9941 on 9938.'
      : 'I counted income when earned and costs when incurred. I worked out the cost of goods sold separately. I listed any changes in opening and closing stock separately under their commodity codes in Total A or Total C, and counted each only once.',
    'I used the same method for tax and the programs. If I farmed last year, I kept the same tax method.',
    'I included the market value of any products I normally sell that I traded, gave away or paid as wages. If I farmed as a crop-share tenant, I counted only my share of income and expenses.',
    'I did not defer any livestock sales or compensation for destroyed animals. I had none deferred from earlier years.',
  ];
  if (slips.some(s => s.box048)) statements.push(method === 'cash'
    ? "I included all my T4A box 048 fees once, before GST/HST. I put any farm contract work on 9601, farm trucking on 9611, machine rentals on 9614, pay for feeding other people's livestock in Total A and other farm work with no separate line on 9600."
    : 'My T4A box 048 fees were for this farm. I included all fees earned in 2025 before GST/HST, even if unpaid. I left out any fees I reported in an earlier year.');
  const incomeChecks: Record<string, string> = {
    '9540': 'I kept payments with a program code and disaster or business risk payments off 9540.',
    '9544': 'I left crop insurance off 9544. I included any AgriStability advances only once.',
    '9601': 'My contract work was a side activity of this farm. I put any machine rentals on 9614.',
    '9605': 'I included only taxable farm patronage dividends. I checked any tax-deferred shares.',
    '9607': 'I included only incidental farm account interest on 9607. I kept it out of other interest income.',
    '9610': 'I checked any sales of soil, sand, gravel or stone for a depletion allowance. I am not claiming one.',
    '9611': 'I included only trucking related to my farm.',
    '9612': 'I included the sales of goods bought for resale on 9612 and left them out of Total A.',
    '9613': 'I checked the income part of any surface leases. I left out capital payments and checked whether I must report a gain.',
    '9614': 'I used 9614 only for renting out farm machinery.',
    '9600': 'I used 9600 only for other farm income with no separate line. I included any insurance for damage to depreciable property only if I spent it all on repairs in a reasonable time.',
  };
  for (const [code] of otherIncome) if (income[code] && incomeChecks[code]) statements.push(incomeChecks[code]);
  if (income['9574'] || income['9575']) statements.push('I left out rebates already deducted from an expense or asset cost. I left recapture to BrightTax.');
  if (inventory) statements.push('I valued any stock under Guide RC4060, including any horses or designated cattle.');
  if (Object.keys(expenses).length || homeOffice) statements.push(
    'I claimed reasonable farm costs once, after any GST/HST I claimed back. I left out capital purchases and improvements.',
    'I kept any farm machinery separate from road vehicles. I entered only the farm share of expenses outside the vehicle section.',
  );
  const checks: Record<string, string> = {
    '9665': 'I used 9665 only for crop, production or hail insurance premiums. I used 9953 for any private livestock premiums.',
    '9815': 'I left out my own pay. I put any pay for related employees on 9816. I did not claim payroll deductions twice.',
    '9836': 'On 9836 I left out penalties, fines, salespeople’s commissions and costs after the point of sale.',
    '9953': 'On 9953 I included only private insurance for allowable commodities. I put any hail premiums on 9665.',
    '9765': 'On 9765 I excluded passenger vehicles and any leases treated as purchases.',
    '9795': 'On 9795 I left out my own labour, improvements and farmhouse repairs.',
    '9796': 'I checked eligible land work paid for under Guide RC4060. I excluded rented-out land, paved roads and capital equipment.',
    '9798': 'I separated any itemized allowable costs from contract work. I left out custom feeding.',
    '9804': 'I checked the limits for any life or health insurance. I did not also claim these premiums as medical expenses.',
    '9805': 'On 9805 I excluded principal, vehicle interest and personal borrowing. I checked any limit for vacant land and left out interest on money borrowed to pay overdue income taxes.',
    '9807': 'I excluded dues for clubs mainly for dining, recreation or sports.',
    '9808': 'I left out office equipment and furniture.',
    '9809': 'I left out fees for capital purchases and for income tax, CPP or EI objections and appeals.',
    '9810': 'I left out payments on land drainage loans.',
    '9816': 'I kept records of reasonable wages actually paid for necessary work. I left out my own pay and board for related employees. I did not claim payroll deductions twice.',
    '9820': `Each small tool cost less than ${formatDollars(parseDollars(federal.values.businessCcaToolLimit.amount))}. I did not also claim depreciation on it.`,
    '9824': 'I left out any basic monthly charge for my home phone.',
    '9827': 'I kept purchases for resale out of Total C.',
    '9896': 'I checked the limits on my other expenses on 9896. I left home costs and terminal losses to BrightTax.',
  };
  for (const [code] of [...allowable, ...nonAllowable]) if (expenses[code] && checks[code]) statements.push(checks[code]);
  statements.push(...homeStatements(homeOffice, true));
  return ['Are these statements true for your farm? Answer no if any is false or you are unsure.',
    ...statements.map(s => '- ' + s)].join('\n');
}
