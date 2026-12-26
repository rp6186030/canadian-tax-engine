// T2042 E (25) pp. 1–4. Codes are in print order, including the catch-all lines.
import federal from '../../../data/2025/federal.json';
import { agriConditionsReason, agriConditionsQuestion, allowable, nonAllowable, otherIncome, programNote, totalA, totalC } from './agriPrograms';
import { formatDollars, parseDollars, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import { amounts, businessDeadlines, cashMethodMessage, earlierConfirmation, homeKeys, homeStatements, readHome, type Business, type BusinessSlips } from './selfEmployment';

export const farmIncome = {
  crops: [
    ['9371', 'Wheat'], ['9372', 'Oats'], ['9373', 'Barley'], ['9374', 'Mixed grains'], ['9375', 'Corn'],
    ['9376', 'Canola'], ['9377', 'Flaxseed'], ['9378', 'Soybeans'], ['9370', 'Grains and oilseeds'],
    ['9421', 'Fruit'], ['9422', 'Potatoes'], ['9423', 'Vegetables (not including potatoes)'], ['9424', 'Tobacco'],
    ['9420', 'Other crops'], ['9425', 'Greenhouse and nursery products'], ['9426', 'Forage crops or seeds'],
  ],
  livestock: [
    ['9471', 'Cattle'], ['9472', 'Swine'], ['9473', 'Poultry'], ['9474', 'Sheep and lambs'],
    ['9470', 'Livestock and animal products revenue'], ['9476', 'Milk and cream (not including dairy subsidies)'],
    ['9477', 'Eggs for consumption'], ['9520', 'Other commodities'],
  ],
  programPayments: [['9541', 'Dairy subsidies'], ['9542', 'Crop insurance'], ['9540', 'Other program payments']],
  other: [
    ['9570', 'Rebates'], ['9601', 'Custom or contract work (includes machine rentals)'],
    ['9604', 'Insurance proceeds'], ['9605', 'Patronage dividends'], ['9600', 'Other income (specify):'],
  ],
} as const;

export const farmExpenses = [
  ['9661', 'Containers and twine'], ['9662', 'Fertilizers and lime'], ['9663', 'Pesticides (herbicides, insecticides, fungicides)'],
  ['9664', 'Seeds and plants'], ['9711', 'Feed, supplements, straw, and bedding'], ['9712', 'Livestock purchased'],
  ['9713', 'Veterinary fees, medicine, and breeding fees'], ['9760', 'Repairs, licences, and insurance'],
  ['9764', 'Gasoline, diesel fuel, and oil'], ['9795', 'Building repairs and maintenance (includes fence repairs)'],
  ['9796', 'Clearing, levelling, and draining land'], ['9797', 'Crop insurance, Revenue Protection Program, and stabilization premiums'],
  ['9798', 'Custom or contract work (includes machine rentals)'], ['9799', 'Electricity'], ['9802', 'Heating fuel and curing fuel'],
  ['9803', 'Insurance program overpayment recapture'], ['9804', 'Insurance'], ['9805', 'Interest and bank charges'],
  ['9808', 'Office expenses'], ['9809', 'Professional fees (includes legal and accounting fees)'], ['9810', 'Property taxes'],
  ['9811', 'Rent (land, buildings, and pasture)'], ['9814', "Salaries, wages, and benefits (including employer's contributions)"],
  ['9820', 'Small tools'], ['9937', 'Mandatory inventory adjustment included in the previous year'],
  ['9938', 'Optional inventory adjustment included in the previous year'], ['9790', 'Total other expenses (see column 7 of Area A on page 5)'],
] as const;
export const incomeRows = Object.values(farmIncome).flat();
const stockKeys = ['purchasedValue', 'fairMarketValue', 'optional'] as const;
type Lines = Readonly<Record<string, Cents>>;
const lossTypes = ['main', 'restricted', 'personal', 'unsure'] as const;
export const farmLossQuestion = [
  'Which describes your farm in 2025? Choose Unsure if you hesitate.',
  '- Main. I made my living from farming. Any other source of income was secondary.',
  '- Restricted. I ran the farm to make a profit and can show that. Farming was not my main source of income.',
  '- Personal. I did not run the farm as a business. For example, the farm had no realistic chance of making a profit now or in the near future.',
  '- Unsure. I need help deciding which applies.',
  'A bad year or a side job does not rule out Main. After a bad year, think about how you usually make your living. Do not choose Main if you usually live on another job or business and it took most of your time and effort in 2025. If farming is usually your living but other work took most of your time and effort in 2025, choose Unsure. If you usually live on another job but spend most of your time on the farm, choose Unsure. Review these points each year.',
  'Look at your own work and income.',
  'Think about farm income before and after expenses, money invested, cash flow, how much of the work you did, past and possible profit, and what you did to carry out your plans.',
  'If unsure, check Chapter 5 of Guide T4002 or ask the CRA. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html',
].join('\n');

export type Farm = {
  readonly lossType?: typeof lossTypes[number] | null;
  readonly agriPrograms: boolean;
  readonly method: 'cash' | 'accrual';
  readonly t4aReportedEarlier?: Cents;
  readonly income: Lines;
  readonly expenses: Lines;
  readonly inventory: Readonly<Record<typeof stockKeys[number], Cents>> | null;
  readonly homeOffice: Business['homeOffice'];
  readonly meetsConditions: boolean;
};
type Entry = Farm | { readonly agriPrograms: true } | null;

function readLines(reader: Reader, raw: unknown, path: string, rows: readonly (readonly [string, string])[], agri = false, accrual = false) {
  const keys = rows.map(([code]) => code);
  if (agri && raw && typeof raw === 'object' && !Array.isArray(raw)
    && Reflect.ownKeys(raw).some(k => typeof k !== 'string' || !keys.includes(k))) {
    return reader.fail(path, 'Use the printed entry lines of T1163. Put commodity and program codes on your own list and enter only their totals on 9950 and 9960. Enter vehicle, depreciation and home costs separately.');
  }
  const obj = reader.object(raw, path, keys);
  if (!obj) return undefined;
  const result: Record<string, Cents> = {};
  for (const [code] of rows) {
    const value = accrual && (code === '9950' || code === '9960') && reader.get(obj, code) !== undefined
      ? reader.money(obj, code, path, true) : reader.optionalMoney(obj, code, path);
    if (value === undefined) return undefined;
    if (value) result[code] = value;
  }
  return result;
}

export function farmOmissions(hasFarmCca: boolean) {
  const check = hasFarmCca
    ? 'Check for vehicle costs or depreciation you left out, including any whole classes you skipped.'
    : 'Check for costs you left out, including vehicle costs and depreciation on tractors, combines, buildings or quota.';
  return check + ' Eligible claims may reduce tax or CPP. Check the Saskatchewan farm and small business capital gains tax credit and the final return of fuel charge proceeds to farmers credit on line 47556. This estimate leaves both out. A fuel charge credit you claim also counts as income.';
}

export const farmConditionsReason = reasonAt('farming.meetsConditions', {
  code: 'FARM_CONDITIONS', cra: 'Form T2042 and Guide T4002',
  message: 'Check the farm income, expenses and inventory rules in Guide T4002. Ask the CRA about any special payments, deferrals or amounts you cannot confirm before estimating your tax.',
});

function readFarmShare(reader: Reader, home: unknown, path: string) {
  const share = amounts(reader, home, join(path, 'homeOffice'), homeKeys.filter(key => key !== 'personalPart'));
  if (!share) return undefined;
  return Object.values(share).some(Boolean) ? { ...share, personalPart: ZERO } : null;
}

export const farming: Section<Entry> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['agriPrograms', 'method', 'income', 't4aReportedEarlier', 'expenses', 'inventory', 'homeOffice', 'meetsConditions', 'lossType']);
    if (!obj) return undefined;
    const agriPrograms = reader.boolean(obj, 'agriPrograms', path);
    if (agriPrograms === undefined) return undefined;
    const t4aReportedEarlier = reader.optionalMoney(obj, 't4aReportedEarlier', path);
    if (t4aReportedEarlier === undefined) return undefined;
    if (!otherYear && agriPrograms && t4aReportedEarlier) return reader.fail(join(path, 't4aReportedEarlier'),
      'For T1163, leave this amount blank. Confirm the year you earned the fees in the farm statements.');
    if (agriPrograms && Reflect.ownKeys(obj).every(k => k === 'agriPrograms' || k === 't4aReportedEarlier')) return { agriPrograms };
    const choice = reader.get(obj, 'lossType');
    const lossType = choice == null ? null : reader.choice(obj, 'lossType', path, lossTypes);
    if (lossType === undefined) return undefined;
    const method = reader.choice(obj, 'method', path, ['cash', 'accrual']);
    if (!otherYear && t4aReportedEarlier && method === 'cash') return reader.fail(join(path, 't4aReportedEarlier'), cashMethodMessage);
    const income = readLines(reader, reader.get(obj, 'income'), join(path, 'income'),
      agriPrograms ? [totalA, ...otherIncome] : incomeRows, agriPrograms, method === 'accrual');
    const expenses = readLines(reader, reader.get(obj, 'expenses'), join(path, 'expenses'),
      agriPrograms ? [totalC, ...allowable, ...nonAllowable] : farmExpenses, agriPrograms, method === 'accrual');
    const stock = reader.get(obj, 'inventory');
    const inventory = stock === null ? null : amounts(reader, stock, join(path, 'inventory'), stockKeys);
    const home = reader.get(obj, 'homeOffice');
    const homeOffice = agriPrograms && home !== null ? readFarmShare(reader, home, path) : readHome(reader, home, path, otherYear);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (!method || !income || !expenses || inventory === undefined || homeOffice === undefined || meetsConditions === undefined) return undefined;
    if (!otherYear && method === 'accrual' && (expenses['9937'] || expenses['9938'] || (inventory && Object.values(inventory).some(Boolean)))) {
      return reader.fail(path, 'With accrual accounting, include changes in inventory in your farm amounts. Leave out the cash method adjustments on lines 9937, 9938, 9941 and 9942.');
    }
    return { agriPrograms, method, income, expenses, inventory, homeOffice, meetsConditions, lossType,
      ...t4aReportedEarlier && { t4aReportedEarlier } };
  },
  reasons(entry, path) {
    if (!entry) return [];
    if (!('method' in entry)) return [reasonAt(join(path, 'agriPrograms'), {
      code: 'FARM_PROGRAMS', cra: 'Guide RC4060, Before you start',
      message: 'Check with your program office whether you need Form T1163. Use T1164 for each additional farm and T1175 for depreciation and home expenses. BrightTax covers only one farm. Check Guide RC4060 before continuing.',
    })];
    // A personal or uncertain loss needs its own explanation before the business checks.
    return entry.meetsConditions || (!entry.t4aReportedEarlier && (entry.lossType === 'personal' || entry.lossType === 'unsure'))
      ? [] : [entry.agriPrograms ? agriConditionsReason : farmConditionsReason];
  },
  warnings: (entry, field) => entry ? [businessDeadlines(field), ...(entry.agriPrograms ? [programNote] : []), {
    field, code: 'FARM_OMISSIONS',
    message: farmOmissions(false),
  }, {
    field, code: 'FARM_RRSP',
    message: 'Use your CRA deduction limit for 2025 on Schedule 7. Do not add this year’s farm profit to that limit.',
  }] : [],
  feeds: () => [],
};

export function farmEntry(entry: Entry) {
  if (!entry || !('method' in entry) || entry.homeOffice || entry.inventory?.optional) return entry;
  // Confirmed participants still have program forms to complete in a zero year.
  if (entry.agriPrograms && entry.meetsConditions) return entry;
  return Object.keys(entry.income).length || Object.keys(entry.expenses).length ? entry : null;
}

export const farmProgramsQuestion = [
  'Are you taking part in AgriStability or AgriInvest for 2025 and producing an allowable commodity?',
  '- For AgriStability, count 2025 coverage, plans to participate and any interim payment or targeted advance for 2025.',
  '- For AgriInvest, count an application you made or plan to make for 2025.',
  '- An old account, a withdrawal or crop insurance alone does not count. Enter taxable Fund 2 withdrawals separately.',
  '- Did you produce an allowable commodity such as grain or cattle? Check Guide RC4060, chapter 3. For AgriInvest, supply-managed products alone do not count. If you produced no allowable commodity, use T2042 and answer no.',
  '- Answer yes only if both parts apply. If unsure, choose Unsure and check with your program office before entering amounts.',
].join('\n');

export const farmIncomeHelp = [
  'Rent from land you rent out is rental income, not farm income, even if you are paid with a share of the crop.',
  '- Use 9470 for beekeeping income and other livestock and animal products with no separate line.',
  '- Use 9540 for other taxable program payments such as disaster aid or compensation for destroying livestock.',
].join('\n');

export const grainHelp = [
  'On T2042, use lines 9371 to 9378 for the grains listed and 9370 for other grains and oilseeds. Put pulses on 9420. On T1163, use the commodity codes for Total A.',
  'Enter the full ticket amount before costs were taken off. Claim eligible costs separately.',
  'With accrual accounting, include all grain you sold in 2025, even if the ticket pays later. The points below are for the cash method.',
  '- A storage ticket is not a sale. Include an ordinary cash purchase ticket in the year you receive it.',
  '- A deferred cash purchase ticket pays without interest after the end of the year you delivered the grain. Include one for grain delivered in 2024. Leave out one for grain delivered in 2025, because it goes in your 2026 income.',
  '- If you swapped a storage ticket for a cash purchase ticket, use the date of the swap as the delivery date.',
  '- These deferral rules apply to wheat, oats, barley, rye, flaxseed and rapeseed (canola) grown in a designated area and delivered to a licensed primary or process elevator. All of Saskatchewan is a designated area.',
  '- For another crop or buyer, a ticket with interest or any uncertainty, check CRA bulletin IT-184R or ask the CRA before continuing.',
].join('\n');

export const farmInventoryHelp = [
  'With the cash method, fill this in if line 9899 of T2042 or line 9969 of T1163 is a loss or you choose to add inventory to income.',
  '- For purchased stock, count feed, seed, fertilizer, fuel, cattle and other animals that you bought, paid for and still had at year-end, whatever year you bought them. Except for the animals in the last point, use the lower of what you paid and market value for each item or group. Add them up. Leave out seed already planted and fertilizer already applied. Enter zero if none.',
  '- For total market value, include all farm stock at year-end, even crops you grew and standing crops. Do not count planted seed or applied fertilizer again.',
  '- Enter any optional amount to add to income, or zero. It cannot be more than the total market value less the mandatory amount. If the mandatory amount is the same or higher, enter zero.',
  "- Horses are valued differently. So are cattle registered under the Animal Pedigree Act if you chose this treatment on your return. If you bought one of these animals from a relative, a connected business or anyone else you did not deal with at arm's length, use the year the seller bought it and the price they paid. Otherwise use your own purchase year and price. You can use the cash cost even if the animal is now worth less. For a lower value or if you are unsure, check the charts in Guide T4002 or RC4060.",
].join('\n');

export function farmingConditionsQuestion(entry: Omit<Farm, 'meetsConditions'>, slips: BusinessSlips) {
  if (entry.agriPrograms) return agriConditionsQuestion(entry, slips);
  const { income, expenses, method, inventory, homeOffice } = entry;
  const statements = [
    'I ran one farm in Saskatchewan for profit as its only owner. I can show how I intended to make a profit. My farm year ended on December 31, 2025.',
    method === 'cash'
      ? 'I counted income when received and costs when paid. I checked any prepaid costs and post-dated cheques. I put any 2024 amount from 9942 on 9937 and any 2024 amount from 9941 on 9938.'
      : 'I counted income when earned and expenses when incurred, even if paid later. I checked any prepaid costs. I worked out the cost of goods sold separately, including changes in stock, using Guide T4002.',
    'I used one method for farm income tax throughout. If I farmed last year, I used the same method then. I included all taxable farm income once, even small payments with no AGR-1 slip.',
    'Apart from crop shares for rent, I included the market value of any products I normally sell that I gave away or traded. If I rented land to another farmer, I reported rent separately as rental income, even if paid in crops.',
    'If I paid rent with a share of my crop, I included its market value in both income and rent or left it out of both.',
    'I checked the reporting year for any deferred grain tickets. I reported all my 2025 livestock sales and payments for destroyed animals in 2025, even if I sold because of drought or flooding. I had none put off from an earlier year.',
    'I left out any loans on unsold crops. I excluded any sales taxes from income. If I received a rebate, grant or assistance for line 9570, I reduced the related expense or asset cost first. I put any remainder on 9570.',
  ];
  if (income['9470']) statements.push('I used 9470 only for livestock and animal products with no separate line, including any beekeeping income.');
  if (income['9542']) statements.push('I used 9542 only for government crop loss insurance.');
  if (income['9540']) statements.push('I used 9540 for other taxable program payments such as disaster aid or compensation for destroying livestock. I left out any dairy subsidies and government crop insurance from that line.');
  if (income['9601']) statements.push('Any custom work or machine rentals on 9601 were a side activity of this farm. I did not run a separate business for them.');
  if (slips.some(s => s.box048)) statements.push(method === 'cash'
    ? 'I included the full amount of every T4A box 048 on 9601 before GST/HST.'
    : 'My T4A box 048 fees were for this farm. On line 9601 before GST/HST, I included all fees earned in 2025, even if unpaid. I left out any fees I reported in an earlier year.');
  if (entry.t4aReportedEarlier) statements.push(earlierConfirmation);
  if (income['9604']) statements.push('I used 9604 only for private insurance covering goods for sale, items already expensed or damage to depreciable property. For damage to depreciable property, I spent the full payment on repairs within a reasonable time. I received no payment to replace depreciable property.');
  if (income['9605']) statements.push('I included only taxable farm patronage dividends on 9605. I checked any tax-deferred shares and left out dividends on personal purchases.');
  if (income['9600']) statements.push('Other income on 9600 is farm income with no separate line. I checked any timber, mineral or surface payments for capital amounts.');
  if (inventory) statements.push('I valued any stock using Guide T4002, including any horses or designated cattle.');
  if (Object.keys(expenses).length || homeOffice) statements.push(
    'I claimed only reasonable costs to earn farm income, once each. I removed any GST/HST I claimed back. I left out capital purchases and improvements. Outside the home section I entered only the farm share.',
    'I kept any farm machinery costs separate from road vehicle costs. I used the vehicle section for any road vehicle claim and the home section for any farmhouse claim.',
  );
  const checks: Record<string, string> = {
    '9711': 'I bought any feed, supplements, straw or bedding I claimed. I left out anything I grew myself.',
    '9795': 'On 9795 I claimed only repairs and maintenance for farm buildings or fences. I left out my own labour.',
    '9796': 'I checked eligible land work and amounts paid under Guide T4002. I excluded rented-out land, paved roads and capital equipment such as well pumps.',
    '9797': 'I kept private insurance out of the crop and program premiums on 9797.',
    '9803': 'I entered only insurance program overpayments I had to repay. I checked box 17 if I received an AGR-1 slip.',
    '9804': 'I used 9804 for deductible farm premiums outside the machinery, crop program and vehicle lines. I checked the limits on any life insurance used as loan security.',
    '9805': 'I claimed only farm interest and bank charges. I checked the limit for any vacant land. I excluded loan principal and interest on personal borrowing, vehicles or money borrowed to pay overdue income taxes.',
    '9808': 'I used 9808 for small office items, leaving out furniture and equipment.',
    '9809': 'I claimed outside professional services for the farm. I left out fees for capital purchases and for tax, CPP or EI objections and appeals.',
    '9810': 'I excluded any land drainage loan payments from property taxes.',
    '9811': 'Rent was for land, buildings or pasture used on this farm.',
    '9814': 'I excluded my own pay and unpaid work. Any wages for my children or spouse or common-law partner were reasonable for necessary work, paid, documented and reported on a T4. I excluded board and lodging for my spouse or common-law partner and dependent children.',
    '9820': `Each tool on 9820 cost less than ${formatDollars(parseDollars(federal.values.businessCcaToolLimit.amount))}. I did not also claim depreciation on it.`,
    '9790': 'I used 9790 only for other eligible costs with no separate line. I applied the limits in Guide T4002 first.',
  };
  for (const [code] of farmExpenses) if (expenses[code] && checks[code]) statements.push(checks[code]);
  statements.push(...homeStatements(homeOffice));
  return ['Are these statements true for your farm? Answer no if any is false or you are unsure.',
    ...statements.map(s => '- ' + s)].join('\n');
}
