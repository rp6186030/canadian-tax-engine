// T776 E (25) Parts 3 and 4 and T4036(E) Rev. 25, chapters 1–4.
// See docs/rental-2025.md for the sources and scope, checked 2026-12-23.
import federal from '../../../data/2025/federal.json';
import { add, minCents, subtract, ZERO, type Cents } from '../../money';
import { saleReasons } from './rentalSales';
import { omitRentalCca, readRentalCca, type RentalCca } from './rentalCca';
import { join, type Reader, type Obj } from '../reader';
import { applyRate, parseRate, type Rate } from '../../rate';
import { reasonAt, type Section } from '../section';

const expenseQuestions = {
  advertising: ['Advertising covers rental ads or fees for finding tenants.'],
  insurance: ['Insurance includes only the premiums for coverage in 2025.'],
  interestAndBankCharges: [
    'I claimed only eligible interest and bank charges. I left out loan principal and did not deduct interest for personal use.',
    'I can include interest on money borrowed to buy or improve the rental and interest paid to tenants on deposits.',
    'For any lump-sum interest, rate reduction fees and early payoff penalties or bonuses I claimed, I spread the cost over the remaining original loan term.',
    `I used only the allowable share of any loan fees, such as mortgage application and guarantee fees. Usually this is ${federal.values.rentalLoanFeeRate.rate} a year for five years, reduced for a short fiscal period.`,
    'I checked the rules in Guide T4036 for any early repayment or fees deductible in full.',
    'I did not also claim rental interest on line 22100.',
  ],
  office: ['Office expenses are small supplies such as stationery. I excluded equipment and furniture.'],
  professionalFees: [
    'Professional fees are for rental work such as preparing leases, collecting overdue rent or keeping accounts.',
    'I excluded legal fees for buying the property.',
  ],
  management: ['Management fees are for managing the property, collecting rent or finding tenants.'],
  repairs: [
    'Repairs cover labour and materials for minor repairs or maintenance.',
    'In Repairs and maintenance, I left out improvements and work needed to make a newly bought building suitable to rent.',
  ],
  salaries: ['Wages and benefits are for rental employees and can include eligible employer contributions.'],
  propertyTaxes: ['Property taxes cover the time the property was available for rent.'],
  travel: [
    'Travel covers reasonable costs of getting to the property. I excluded meals, lodging and motor vehicle expenses.',
    'If I have one rental property, it is in my area. I counted only trips to take tools and materials for necessary repairs or maintenance I did myself.',
    'If I have multiple properties, they are at two or more sites away from my home. In that case I can also count trips to collect rent, supervise repairs or manage them.',
  ],
  utilities: ['My rental agreement makes me responsible for the utilities I included.'],
  other: [
    'I used Other expenses for eligible deductions with no separate expense line on Form T776. I left out amounts entered elsewhere.',
    'For landscaping I used the amount paid in 2025. For condo fees I used only current costs.',
    'I checked the allowable share of any lease cancellation or phone costs. I excluded the basic home phone rate and the cost of buying a phone.',
  ],
};
type Expense = keyof typeof expenseQuestions;
export const expenseKeys = Object.keys(expenseQuestions) as Expense[];
type RentalSet = {
  readonly grossRents: Cents;
  readonly otherIncome: Cents;
  readonly personalPortion: Cents;
  readonly expenses: Readonly<Record<Expense, Cents>>;
  readonly meetsConditions: boolean;
  readonly ownershipPercent: Rate | null;
  readonly coOwnerExpenses: Cents;
};
type Rental = RentalSet & {
  readonly minimumTaxCarryingCharges?: Cents | null;
  readonly additionalProperties: readonly RentalSet[];
  readonly cca: RentalCca | null;
};

export const coOwnerHelp = {
  ownershipPercent: 'Enter the percentage of the property you own, for example 50 for half or 33.333333 for one third. Use your share of ownership, not a different split you agreed on. Leave it blank only if you own the whole property. Group rentals only when all owners and shares match. Round to six decimal places if needed.',
  coOwnerExpenses: 'Enter only your own extra deductible expenses on line 9945. Leave out anything already in the expenses for all owners or claimed elsewhere. Enter 0.00 if you have none.',
};

export function rentalConditionsQuestion(entry: Omit<RentalSet, 'meetsConditions'>): string {
  const costs = expenseKeys.filter(key => entry.expenses[key] > ZERO);
  const statements = [
    ...(entry.ownershipPercent ? [
      'I entered my ownership percentage for this group of Canadian rentals. I used the same share for income and losses.',
      'I entered the rent and other income for all owners. For each shared cost I claimed, I entered the full expense and included all owners’ personal use in the personal portion.',
      ...(entry.coOwnerExpenses ? [
        'On line 9945 I claimed only my own eligible rental costs, such as interest on my own loan to buy my share. I excluded loan principal and personal costs.',
        'I left these costs out of the shared expenses. I did not claim them anywhere else, including line 22100.',
      ] : []),
    ] : ['I owned each Canadian rental in this group on my own.']),
    'I held the rental property to earn a profit. I left out payments just for sharing household costs with family or roommates.',
    'I provided at most basic services such as heat, light, parking or laundry facilities.',
    'I did not run a rental business or offer tenants extra services such as cleaning, security or meals.',
    'I entered all my 2025 rentals, grouped by owners and ownership percentages. I used one of these methods.',
    'Accrual counts income when earned and expenses when incurred.',
    'Cash counts income when received and expenses when paid. A postdated cheque held as security counts when payable.',
    'Cash is allowed only if almost nothing was owed to me and no expenses were outstanding at year-end. It must give almost the same net result as accrual.',
    'I reported rent in money under gross rents. I used line 8230 for other rental income, including rent in goods or services.',
    'I included any rent recovered in 2025 after an earlier write-off.',
    'If I claimed uncollectible rent, I used accrual. I included the rent in income for 2025 or an earlier year, or it was deemed included.',
    'I have proof that any rent I wrote off became uncollectible in 2025 and was still owed at year-end.',
    'For any write-off involving a tenant I did not deal with at arm’s length, I verified the facts supporting the amount.',
    'I entered any eligible write-off once in Other expenses (line 9270), even if it exceeded the year’s rent. I did not reduce gross rents.',
    'I can deduct eligible disability-related changes, such as a wheelchair ramp, in the year I paid for them.',
    'If I chose this deduction, I entered the eligible amount paid in 2025 in Other expenses (line 9270). I left it out of the building’s capital cost.',
  ];
  if (entry.otherIncome > ZERO) statements.push(
    'I used fair market value for any goods, services or crop shares received as rent.',
    'I included the reportable part of any payments for granting, extending, allowing or cancelling a lease or sublease.',
  );
  if (costs.length) statements.push('I entered full expenses before personal use. I counted each cost once and entered any personal share separately.');
  if (costs.length || entry.coOwnerExpenses) statements.push(
    'After removing personal use, I claimed only reasonable costs to earn rent that Guide T4036 allows for 2025.',
    'Current expenses usually recur or restore the property. A new appliance or an improvement beyond the original condition is usually a capital cost. I excluded capital costs except for eligible disability-related changes I chose to deduct.',
    'I excluded land transfer taxes, penalties on tax assessments and the value of my own work.',
    'I applied the timing rules in Guide T4036 to any prepaid expenses. I did not deduct them twice.',
    'For any construction or renovation, I followed Guide T4036. I limited eligible interest, legal and accounting fees and property taxes for that work to rent from that building.',
    'I did not use vacant land interest or property taxes to create or increase a loss on that land.',
    'I am not claiming a loss caused by charging someone I know less than I would charge another tenant.',
    ...costs.flatMap(key => expenseQuestions[key]),
  );
  if (entry.personalPortion > ZERO) statements.push(
    'I split shared costs using a reasonable basis such as floor area, number of rooms or use of shared rooms.',
  );
  return ['Are these statements true for your rentals? Skip statements about costs you did not have. Answer no if any applicable statement is false or you are unsure. Check Guide T4036.',
    ...statements.map(text => '- ' + text)].join('\n');
}

const keys = ['grossRents', 'otherIncome', 'expenses', 'personalPortion', 'meetsConditions', 'ownershipPercent', 'coOwnerExpenses'];

function readSet(reader: Reader, obj: Obj, path: string, otherYear: boolean): RentalSet | undefined {
  let ownershipPercent: Rate | null = null;
  if (Object.hasOwn(obj, 'ownershipPercent')) {
    const value = obj.ownershipPercent;
    if (typeof value !== 'string' || !/^0*(?:[0-9]{1,2}(?:\.[0-9]{1,6})?|100(?:\.0{1,6})?)$/.test(value) || !/[1-9]/.test(value)) {
      return reader.fail(join(path, 'ownershipPercent'), 'Enter a percentage above zero and up to 100 as text with up to six decimals and no percent sign.');
    }
    const rate = parseRate(value.replace(/^0+(?=\d)/, '') + '%');
    if (rate.numerator !== rate.denominator) ownershipPercent = rate;
  }
  const coOwnerExpenses = ownershipPercent || Object.hasOwn(obj, 'coOwnerExpenses')
    ? reader.requiredMoney(obj, 'coOwnerExpenses', path) : ZERO;
  if (coOwnerExpenses === undefined) return undefined;
  if (coOwnerExpenses && !ownershipPercent) return reader.fail(join(path, 'coOwnerExpenses'),
    'Only a co-owner can use line 9945. Check your ownership percentage or include eligible costs in the regular expenses.');
  const grossRents = reader.requiredMoney(obj, 'grossRents', path);
  const otherIncome = reader.requiredMoney(obj, 'otherIncome', path);
  const personalPortion = reader.requiredMoney(obj, 'personalPortion', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const field = join(path, 'expenses');
  const costs = reader.object(reader.get(obj, 'expenses'), field, expenseKeys);
  if (!costs) return undefined;
  const expenses = {} as Record<Expense, Cents>;
  let total = 0n;
  for (const key of expenseKeys) {
    const amount = reader.requiredMoney(costs, key, field);
    if (amount === undefined) return undefined;
    expenses[key] = amount;
    total += BigInt(amount);
  }
  if (grossRents === undefined || otherIncome === undefined || personalPortion === undefined || meetsConditions === undefined) return undefined;
  if (BigInt(grossRents) + BigInt(otherIncome) > BigInt(Number.MAX_SAFE_INTEGER)) {
    return reader.fail(path, 'Gross rents and other rental income total too much to calculate safely. Check both amounts.');
  }
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) return reader.fail(field, 'Rental expenses total too much to calculate safely. Check the amounts.');
  if (!otherYear && BigInt(personalPortion) > total) {
    return reader.fail(join(path, 'personalPortion'), 'The personal portion cannot exceed total rental expenses.');
  }
  return { grossRents, otherIncome, personalPortion, expenses, meetsConditions, ownershipPercent, coOwnerExpenses };
}

function hasAmounts(set: RentalSet) {
  return Boolean(set.grossRents || set.otherIncome || set.personalPortion || set.coOwnerExpenses || expenseKeys.some(key => set.expenses[key]));
}

export function rentalPath(index: number) {
  return index === 0 ? 'rentalIncome' : `rentalIncome.additionalProperties[${index - 1}]`;
}

export const rentalIncome: Section<Rental | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, [...keys, 'cca', 'additionalProperties', 'minimumTaxCarryingCharges']);
    if (!obj) return undefined;
    const first = readSet(reader, obj, path, otherYear);
    if (!first) return undefined;
    const rows = Object.hasOwn(obj, 'additionalProperties') ? obj.additionalProperties : [];
    if (!Array.isArray(rows)) return reader.fail(join(path, 'additionalProperties'), 'Enter a list of rental groups.');
    const additionalProperties: RentalSet[] = [];
    for (let i = 0; i < rows.length; i++) {
      const field = rentalPath(i + 1);
      const row = reader.object(Object.hasOwn(rows, i) ? rows[i] : undefined, field, keys);
      if (!row) return undefined;
      const set = readSet(reader, row, field, otherYear);
      if (!set) return undefined;
      additionalProperties.push(set);
    }
    const cca = Object.hasOwn(obj, 'cca') ? readRentalCca(reader, obj.cca, join(path, 'cca'), rows.length + 1, otherYear) : null;
    if (cca === undefined) return undefined;
    // T691 Part 1 line 5. The combined expense fields give only a ceiling.
    const charges = reader.optionalMoney(obj, 'minimumTaxCarryingCharges', path);
    if (charges === undefined) return undefined;
    const ceiling = [first, ...additionalProperties].reduce((sum, set) => {
      const costs = add(...Object.values(set.expenses));
      const possible = minCents(add(set.expenses.interestAndBankCharges, set.expenses.other), subtract(costs, set.personalPortion));
      return sum + BigInt(set.coOwnerExpenses) + BigInt(set.ownershipPercent ? applyRate(possible, set.ownershipPercent) : possible);
    }, 0n);
    if (!otherYear && charges && BigInt(charges) > ceiling) return reader.fail(path + '.minimumTaxCarryingCharges',
      'Carrying charges cannot exceed your share of eligible rental expenses. Check lines 8710, 9270 and 9945 and leave out personal use.');
    const minimumTaxCarryingCharges = charges ?? (ceiling === 0n ? ZERO : null);
    if (!cca && !hasAmounts(first) && !additionalProperties.some(hasAmounts)) return null;
    const shared = first.ownershipPercent || additionalProperties.some(set => set.ownershipPercent);
    return { ...first, additionalProperties, minimumTaxCarryingCharges, cca: cca && shared ? { ...cca, coOwned: true } : cca };
  },
  reasons(entry, path) {
    if (!entry) return [];
    const sets = [entry, ...entry.additionalProperties];
    const sold = new Set<number>();
    for (const [i, row] of entry.cca?.classes.entries() ?? []) {
      if (!row.sales) continue;
      const reasons = saleReasons(row.sales, path + '.cca.classes[' + i + ']');
      if (reasons.length) return reasons;
      sold.add(row.sales.rentalGroup - 1);
    }
    const missing = sets.findIndex((set, i) => !set.meetsConditions && (hasAmounts(set) || sold.has(i)));
    if (missing >= 0 || (!sold.size && !entry.meetsConditions && !sets.some(hasAmounts))) {
      return [reasonAt(join(missing < 0 ? path : rentalPath(missing), 'meetsConditions'), {
        code: 'RENTAL_CONDITIONS', cra: 'Form T776; Guide T4036',
        message: 'Check ownership, rental income and eligible expenses against Guide T4036. BrightTax needs the rental conditions confirmed before it can show an estimate.',
      })];
    }
    return entry.cca && !entry.cca.meetsConditions ? [reasonAt(join(path, 'cca.meetsConditions'), {
      code: 'RENTAL_CCA_CONDITIONS', cra: 'Form T776, Area A and Guide T4036, Chapter 4',
      message: sold.size ? 'Check your rental classes, balances and sales with the CRA. You must report sales even when you claim no depreciation.'
        : 'Check your rental CCA conditions with the CRA. ' + omitRentalCca,
    })] : [];
  },
  warnings(entry, field) {
    if (!entry) return [];
    const notes = [];
    const classes = entry.cca?.classes.some(c => c.openingUcc || c.additions || c.sales);
    if (entry.cca?.classes.some(c => c.sales)) notes.push({ field: field + '.cca', code: 'RENTAL_SALES',
      message: 'Report each sale on Schedule 3 and Form T776. Keep records of how you split the price and costs. If this was your last year renting, mark the final year in Part 1 of Form T776. Check any eligible costs you left out as they may reduce your tax.'
        + (entry.cca.classes.some(c => c.sales?.dispositions.some(s => s.land))
          ? ' The CRA pages we checked do not say how to claim a penalty for paying off a mortgage early because of a sale. Ask the CRA before you file. It could lower your tax.' : ''),
    });
    if (!classes) notes.push({
      field, code: 'RENTAL_NO_CCA',
      message: 'This estimate leaves out capital cost allowance (CCA). You can claim any amount from zero to the maximum allowed for the year. You cannot use CCA to create or increase a rental loss.',
    });
    if (entry.ownershipPercent || entry.additionalProperties.some(set => set.ownershipPercent)) {
      notes.push({ field, code: 'RENTAL_CO_OWNERS',
        message: 'Complete Part 2 of Form T776 with the other owners’ details. Compare the whole rental amounts and ownership percentages with them. BrightTax cannot check another return. Rounding two shares can make a cent of difference. Use line 9945 only for eligible costs of your own, such as interest on your own loan to buy your share. If a cost is in the shared expenses on any owner’s return, leave it off line 9945, even if you paid the bill yourself. Leaving out an eligible cost may increase your tax.',
      });
      if (classes) notes.push({ field: field + '.cca', code: 'RENTAL_CCA_SHARE',
        message: 'Form T776 page 7, note 10 says to claim only your share of amount ii on line 9936. Area A here already shows your share. Do not split it again.',
      });
    }
    return notes;
  },
  feeds: () => [],
};
