// T2125 E (25) Parts 3–5 and 7, T4A (25) p2 and T4002 chapters 1–3. See docs/self-employment-2025.md.
import federal from '../../../data/2025/federal.json';
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';

const expenseChecks = {
  advertising: [
    'I checked Canadian content and ownership rules where required. They do not apply to foreign websites.',
    'I left out foreign broadcasts aimed mainly at Canada and limited periodical ads as Guide T4002 requires.',
  ],
  meals: [
    'I entered the full business cost of meals and entertainment, including travel meals. It was reasonable in the circumstances.',
    `The usual ${federal.values.businessMealsRate.rate} limit applies to all of it. I checked the exceptions in Guide T4002, line 8523.`,
    'I checked any meals sold to customers, billed separately, included in employee income or provided at special work sites or camps.',
    'I checked any staff events, charity events, conventions, long-haul trips and special food costs for couriers or rickshaw drivers.',
  ],
  badDebts: ['I included each debt in income and determined in 2025 that it was a bad debt.'],
  insurance: ['I included only deductible business premiums. I checked any life insurance used as loan collateral.'],
  interestAndBankCharges: [
    'I included only deductible business interest and bank charges. I left out loan principal, personal borrowing and capitalized interest.',
    'I spread any rate reduction fees and early repayment charges over the remaining original term.',
    'I checked the limits and timing for any loan fees, policy loans and vacant land under Guide T4002, line 8710.',
  ],
  taxesLicencesMemberships: ['I included only eligible business taxes, licences, dues and subscriptions. I excluded clubs mainly for dining, recreation or sports.'],
  office: ['Office costs are small items such as stamps. I left out furniture and equipment.'],
  supplies: ['I used the supplies to provide goods or services.'],
  professionalFees: ['I used outside professional services for the business. I left out capital purchases and objections or appeals about income tax, CPP, QPP or EI.'],
  management: ['Management and administration costs were for running the business.'],
  rent: ['Rent was for property used in the business outside my home.'],
  repairs: ['I included only labour and materials for minor repairs and maintenance. I left out improvements and my own labour.',
    'For any daycare repairs, I can show that daily operations caused the damage and insurance did not cover it.'],
  salaries: ['I included only employee pay, benefits and eligible employer contributions. I left out my own pay and drawings.'],
  propertyTaxes: ['Property taxes were for business property outside my home.'],
  travel: ['I travelled to earn business income. I left meals and entertainment out of travel costs.'],
  utilities: ['I used these utilities for the business. I excluded the basic home phone charge and personal calls.'],
  fuel: ['I used this fuel for the business. I left out motor vehicle fuel.'],
  delivery: ['Delivery, freight and express costs were for the business and are outside the cost of goods sold.'],
  other: ['I used line 9270 only for eligible costs with no separate line. I applied the limits in Guide T4002 for each cost.'],
};
export const goodsKeys = ['openingInventory', 'purchases', 'directWages', 'subcontracts', 'otherCosts', 'closingInventory'] as const;
export const homeKeys = ['heat', 'electricity', 'insurance', 'maintenance', 'mortgageInterest', 'propertyTaxes', 'other', 'personalPart', 'carriedForward'] as const;
export const costKeys = Object.keys(expenseChecks) as (keyof typeof expenseChecks)[];
type Amounts<K extends string> = Readonly<Record<K, Cents>>;
export type Business = {
  readonly kind: 'business' | 'professional' | 'commission';
  readonly sales: Cents;
  readonly t4aReportedEarlier?: Cents;
  readonly commissionSplit?: { readonly gross: Cents; readonly net: Cents; readonly reportedEarlier?: Cents };
  readonly courierDays?: number;
  readonly commissionMethod?: 'cash' | 'accrual';
  readonly otherIncome: Cents;
  readonly goodsSold: Amounts<typeof goodsKeys[number]> | null;
  readonly expenses: Amounts<typeof costKeys[number]>;
  readonly homeOffice: Amounts<typeof homeKeys[number]> | null;
  readonly meetsConditions: boolean;
};

export type BusinessSlips = readonly { readonly box020?: Cents | null; readonly box048?: Cents | null }[];
export const commissionSplitQuestion = 'Did this same business earn both commissions and other business income? Enter the gross commissions included in line 8000 and the net commission profit or loss from your books after deductible costs. Use a minus sign for a loss.';
export const courierDaysQuestion = 'On how many normal eight-hour days did you need extra food or drinks as a self-employed foot or bicycle courier or rickshaw driver? Count each day once. Leave this blank if you are not claiming the daily amount.';
export const commissionMethodQuestion = 'Do you count commissions when you receive them (cash) or when you earn them (accrual)?';
export function t4aReportedEarlierQuestion(commission: boolean) {
  const fees = commission ? 'commissions in box 020' : 'fees in box 048';
  return `How much of the ${fees} on your 2025 T4A slips did you report in an earlier year? Leave this blank if none. If you are unsure, check your earlier returns and answer no to the income statements until you are sure.` +
    ` Do not include ${commission ? 'commissions' : 'fees'} you earned in an earlier year but did not report. Ask the CRA how to correct that year.`;
}

export const earlierConfirmation = 'I checked the amount I reported earlier against my previous returns.';

function slipTotal(slips: BusinessSlips, box: 'box020' | 'box048') {
  return slips.reduce((sum, s) => sum + BigInt(s[box] ?? ZERO), 0n);
}

// Only groups set aside by checkInput have no current income, costs, vehicle or CCA.
export function lateT4aConditionsQuestion(input: TaxInput) {
  const { lateT4a, t4aSlips } = input;
  if (!lateT4a || input.selfEmployment || input.farming) return null;
  const { selfEmployment, farming } = lateT4a;
  if (selfEmployment && farming) return null;
  const commission = selfEmployment?.kind === 'commission';
  if (selfEmployment?.commissionSplit) return null;
  if (t4aSlips.some(s => commission ? s.box048 : s.box020)) return null;
  const earlier = farming && 'method' in farming ? farming.t4aReportedEarlier : selfEmployment?.t4aReportedEarlier;
  if (!earlier || BigInt(earlier) !== slipTotal(t4aSlips, commission ? 'box020' : 'box048')) return null;
  return [
    'Are these statements true? Answer no if any is false or you are unsure.',
    farming ? '- I had no activity on this farm in 2025.' : '- I had no activity in this business in 2025.',
    commission ? '- I reported the full amount of my T4A box 020 commissions in an earlier year.'
      : '- I reported the full amount of my T4A box 048 fees in an earlier year.',
    '- ' + earlierConfirmation,
  ].join('\n');
}

export function selfEmploymentConditionsQuestion(entry: Omit<Business, 'meetsConditions'>, slips: BusinessSlips): string {
  const statements = [
    'I am the sole owner of one unincorporated business. I intend to earn a profit and have evidence of that.',
    entry.kind === 'commission'
      ? 'I earned commissions on my own account. I used either cash or accrual consistently for income and costs.'
      : 'I counted income when earned and costs when incurred, even if payment came later.',
    'I included all regular sales, fees or commissions on line 8000 after removing GST/HST, provincial sales tax, returns, allowances, discounts and GST/HST adjustments. I left out sales of equipment used in the business.',
  ];
  if (entry.kind === 'professional') statements.push('I accounted for work in progress under Guide T4002, Chapter 2.');
  if (entry.commissionSplit) statements.push(
    'The commissions and other business income belong to this one business. I used the accrual method for both.',
    'My books show how I split deductible costs, including shared expenses and any allowed home costs. I counted each cost once.',
    'I included all commissions earned in 2025 before GST/HST, even if unpaid. I left out commissions reported earlier.',
  );
  if (slips.some(s => s.box020)) {
    statements.push('My T4A box 020 commissions were for this business.');
    if (!entry.commissionSplit && entry.commissionMethod !== 'accrual') statements.push('If I count income when received, I included all commissions received in 2025 in sales before GST/HST.');
    if (!entry.commissionSplit && entry.commissionMethod !== 'cash') statements.push('If I count income when earned, I included all commissions earned in 2025 before GST/HST, even if unpaid, and left out any I reported in an earlier year.');
  }
  if (slips.some(s => s.box048)) statements.push('My T4A box 048 fees were for this business. In sales before GST/HST, I included all fees earned in 2025, even if unpaid. I left out any fees I reported in an earlier year.');
  if (entry.t4aReportedEarlier || entry.commissionSplit?.reportedEarlier) statements.push(earlierConfirmation);
  if (entry.otherIncome) statements.push('I used line 8230 for other business income, including any bad debts recovered. I first applied any assistance against related costs as Guide T4002 requires.');
  const goods = entry.goodsSold;
  const home = entry.homeOffice;
  const costs = costKeys.filter(key => entry.expenses[key]);
  if ((goods && Object.values(goods).some(Boolean)) || costs.length || entry.courierDays || home) statements.push(
    'I counted each cost once. I used only reasonable costs to earn business income, with the timing and limits in Guide T4002.',
    'I kept capital costs out of current expenses and excluded any GST/HST remitted or claimed as an input tax credit.',
    'I reduced costs by any related rebates, grants or assistance. I applied the rules for any prepaid expenses.',
    'I excluded donations, political contributions, income tax interest and penalties, and any fines I cannot deduct.',
    'I kept all vehicle costs in the vehicle section and home workspace costs in Part 7. Elsewhere I entered only the business share.',
  );
  if (goods?.openingInventory || goods?.closingInventory) statements.push(
    'I counted any raw materials, goods in process and finished goods using a consistent inventory method allowed by Guide T4002.',
    'Opening inventory matches last year’s closing inventory or is zero in my first year.',
  );
  if (goods?.purchases) statements.push('I removed any returns, allowances, discounts and goods taken for personal use from purchases.');
  if (goods?.directWages) statements.push('Direct wages cover employees making the goods. I excluded my pay and withdrawals.');
  if (goods?.subcontracts) statements.push('Subcontracts cover outside help with the goods I sell.');
  if (goods?.otherCosts) statements.push('Other costs relate directly to the goods I sell.');
  statements.push(...costs.flatMap(key => expenseChecks[key]));
  if (entry.courierDays) statements.push(
    'I was a self-employed foot or bicycle courier or rickshaw driver. My log shows the dates and hours I worked.',
    'I counted only normal eight-hour days when the work required extra food or drinks. I claimed only the daily amount for them and left them out of ordinary meals and all other expenses.',
  );
  // T4002 chapters 2–3. Ask once for lines 8340 and 9060 together.
  if (goods?.directWages || entry.expenses.salaries) statements.push(
    'I left out the value of unpaid help and any board or lodging for my spouse, common-law partner or dependent children.',
    'If I included wages for my spouse, common-law partner or child, I paid them for work needed to earn income. The pay was reasonable for their age and matched what I would pay someone else.',
    'For any such wages, I reported the pay on a T4 and kept proof of payment. I kept a signed receipt for cash or the cancelled cheque for payment by cheque.',
    'If I paid a family member with business products, I included their value in both sales and wages.',
  );
  statements.push(...homeStatements(home));
  return ['Are these statements true? Answer no if any applicable statement is false or you are unsure. Check Guide T4002.',
    ...statements.map(s => '- ' + s)].join('\n');
}

export function homeStatements(home: Business['homeOffice'], farmShare = false) {
  const statements: string[] = [];
  if (home) {
    statements.push('Either my home workspace is my main place of business, or I use it only to earn business income and regularly meet clients, customers or patients there on an ongoing basis.');
    if (homeKeys.some(k => k !== 'carriedForward' && home[k])) statements.push(
      farmShare ? 'I entered only the farm share of home costs. I used a reasonable basis such as floor area and left out home depreciation.'
        : 'I entered home costs before personal use. I calculated the personal part on a reasonable basis such as floor area.',
      'For shared rooms I allowed only the business hours out of each day. I adjusted for any part weeks or years.',
    );
    if (home.mortgageInterest) statements.push('I left mortgage principal out of mortgage interest.');
    if (home.other) statements.push('Other home costs, such as rent, relate to the workspace.');
    if (home.carriedForward) statements.push('I brought forward only unused eligible home costs from this business for 2024.');
  }
  return statements;
}

export function amounts<K extends string>(reader: Reader, raw: unknown, field: string, keys: readonly K[]) {
  const obj = reader.object(raw, field, keys);
  if (!obj) return undefined;
  const values = {} as Record<K, Cents>;
  for (const key of keys) {
    const amount = reader.requiredMoney(obj, key, field);
    if (amount === undefined) return undefined;
    values[key] = amount;
  }
  return values;
}

export function readHome(reader: Reader, home: unknown, path: string, otherYear: boolean) {
  if (home === null) return null;
  const homeOffice = amounts(reader, home, join(path, 'homeOffice'), homeKeys);
  if (!homeOffice) return undefined;
  if (!otherYear) {
    const total = homeKeys.reduce((sum, k) => k === 'personalPart' || k === 'carriedForward' ? sum : sum + BigInt(homeOffice[k]), 0n);
    if (BigInt(homeOffice.personalPart) > total) return reader.fail(join(path, 'homeOffice.personalPart'), 'Personal use cannot exceed current home costs.');
  }
  return Object.values(homeOffice).some(Boolean) ? homeOffice : null;
}

export function deadline(date: string) {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));
}

export function businessDeadlines(field: string) {
  return { field, code: 'BUSINESS_DEADLINES',
    message: `File your 2025 return by ${deadline(federal.values.businessFilingDate.date)}. Pay any balance by ${deadline(federal.values.businessPaymentDate.date)}.`,
  };
}

function readSplit(reader: Reader, raw: unknown, path: string): Business['commissionSplit'] | null {
  if (raw == null) return null;
  const obj = reader.object(raw, path, ['gross', 'net', 'reportedEarlier']);
  if (!obj) return undefined;
  const gross = reader.requiredMoney(obj, 'gross', path);
  const net = reader.requiredMoney(obj, 'net', path, true);
  const reportedEarlier = reader.optionalMoney(obj, 'reportedEarlier', path);
  if (gross === undefined || net === undefined || reportedEarlier === undefined) return undefined;
  if (net > gross) return reader.fail(join(path, 'net'), 'Net commissions cannot exceed gross commissions.');
  return gross || net || reportedEarlier ? { gross, net, ...reportedEarlier && { reportedEarlier } } : null;
}

export const selfEmployment: Section<Business | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['kind', 'sales', 't4aReportedEarlier', 'commissionMethod', 'commissionSplit', 'courierDays', 'otherIncome', 'goodsSold', 'expenses', 'homeOffice', 'meetsConditions']);
    if (!obj) return undefined;
    const kind = reader.choice(obj, 'kind', path, ['business', 'professional', 'commission']);
    const sales = reader.requiredMoney(obj, 'sales', path);
    const t4aReportedEarlier = reader.optionalMoney(obj, 't4aReportedEarlier', path);
    const commissionMethod = reader.get(obj, 'commissionMethod') == null ? null
      : reader.choice(obj, 'commissionMethod', path, ['cash', 'accrual']);
    const commissionSplit = readSplit(reader, reader.get(obj, 'commissionSplit'), join(path, 'commissionSplit'));
    const courierDays = reader.get(obj, 'courierDays') == null ? 0 : reader.integer(obj, 'courierDays', 0,
      otherYear ? Number.MAX_SAFE_INTEGER : Number(federal.values.businessCcaYearDays.multiplier),
      'Count whole eligible days once each, up to the number of days in the year.', path);
    if (commissionSplit === undefined || courierDays === undefined) return undefined;
    const otherIncome = reader.requiredMoney(obj, 'otherIncome', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    const expenses = amounts(reader, reader.get(obj, 'expenses'), join(path, 'expenses'), costKeys);
    const goods = reader.get(obj, 'goodsSold');
    const home = reader.get(obj, 'homeOffice');
    const goodsSold = goods === null ? null : amounts(reader, goods, join(path, 'goodsSold'), goodsKeys);
    const homeOffice = readHome(reader, home, path, otherYear);
    if (!kind || sales === undefined || t4aReportedEarlier === undefined || commissionMethod === undefined || otherIncome === undefined || meetsConditions === undefined ||
        !expenses || goodsSold === undefined || homeOffice === undefined) return undefined;
    if (!otherYear && commissionSplit) {
      if (kind !== 'business') return reader.fail(join(path, 'commissionSplit'), 'Use the split only for one business with commissions and other business income. Professional income needs its own form.');
      if (commissionSplit.gross > sales) return reader.fail(join(path, 'commissionSplit.gross'), 'Gross commissions cannot exceed the sales on line 8000.');
    }
    if (goodsSold && kind !== 'business') return reader.fail(join(path, 'goodsSold'), 'Use Part 3D only for business income. Otherwise leave goods sold blank.');
    if (!otherYear && commissionMethod && kind !== 'commission') return reader.fail(join(path, 'commissionMethod'), 'Use the commission method only for a commission business.');
    if (!otherYear && t4aReportedEarlier && kind === 'commission' && !commissionMethod) {
      return reader.fail(join(path, 'commissionMethod'), 'Choose how you count commission income before entering commissions reported earlier.');
    }
    if (!otherYear && t4aReportedEarlier && commissionMethod === 'cash') return reader.fail(join(path, 't4aReportedEarlier'), cashMethodMessage);
    return { kind, sales, otherIncome, goodsSold, expenses, homeOffice, meetsConditions,
      ...commissionSplit && { commissionSplit }, ...courierDays && { courierDays },
      ...t4aReportedEarlier && { t4aReportedEarlier }, ...commissionMethod && { commissionMethod } };
  },
  reasons: (entry, path) => entry && !entry.meetsConditions ? [reasonAt(join(path, 'meetsConditions'), {
    code: 'BUSINESS_CONDITIONS', cra: 'Form T2125 and Guide T4002',
    message: entry.commissionSplit || entry.courierDays
      ? [entry.commissionSplit && 'Check the gross commissions and the commission profit or loss in your books. If you cannot split the costs, ask the CRA how to report the two amounts.',
        entry.courierDays && 'Check your work log. BrightTax covers only the flat amount for normal eight-hour days. Ask the CRA about other shifts or higher costs.',
        'Check the income and expense rules for this business.'].filter(Boolean).join(' ')
      : 'Check the income, any T4A slips and the expense rules that apply to you. BrightTax only handles meals subject to the ordinary limit.',
  })] : [],
  warnings: (entry, field) => entry ? [businessDeadlines(field)] : [],
  feeds: () => [],
};

// Vehicle costs or CCA can be the only expense, even in a year with no sales.
export function businessEntry(reader: Reader, { selfEmployment: entry, businessVehicle, businessCca, farming }:
  Pick<TaxInput, 'selfEmployment' | 'businessVehicle' | 'businessCca' | 'farming'>) {
  if (businessVehicle?.cca && businessCca && businessVehicle.cca.days !== businessCca.days) {
    reader.fail('businessVehicle.cca.days', 'Use the same fiscal period for vehicle and equipment depreciation.');
  }
  if (businessCca && !entry && !farming) reader.fail('businessCca', 'Enter your business details before claiming equipment depreciation.');
  if (businessVehicle && !entry && !farming) reader.fail('businessVehicle', 'Enter your business details before claiming vehicle costs.');
  if (!entry || (!farming && (businessVehicle || businessCca)) || entry.sales || entry.courierDays || entry.commissionSplit?.net || entry.otherIncome || entry.homeOffice) return entry;
  return Object.values(entry.expenses).some(Boolean) || Object.values(entry.goodsSold ?? {}).some(Boolean) ? entry : null;
}

export function businessCostWarnings({ selfEmployment, businessVehicle, businessCca, rentalIncome }: TaxInput) {
  if (!selfEmployment) return [];
  if (businessVehicle?.cca || businessVehicle?.lease) return [{ field: 'selfEmployment', code: 'BUSINESS_COSTS_OMITTED',
    message: 'Check for eligible costs you left out, including equipment depreciation. Claiming them may reduce your tax.',
  }];
  if (businessCca) return [{ field: 'selfEmployment', code: 'BUSINESS_COSTS_OMITTED',
    message: businessVehicle
      ? 'This estimate leaves out vehicle lease costs and CCA on anything you did not enter. Check whether claiming eligible costs would reduce your tax.'
      : 'This estimate leaves out motor vehicle expenses and CCA on anything you did not enter. Check whether claiming eligible costs would reduce your tax.',
  }];
  const cca = rentalIncome?.cca ? 'business CCA' : 'capital cost allowance (CCA)';
  return [{ field: 'selfEmployment', code: 'BUSINESS_COSTS_OMITTED',
    message: businessVehicle
      ? `This estimate leaves out ${cca}. If you leased the vehicle, it also leaves out lease costs. Check whether claiming eligible costs would reduce your tax.`
      : `This estimate leaves out ${cca} and motor vehicle expenses. You may choose to claim no CCA. Check whether claiming eligible costs would reduce your tax.`,
  }];
}

export const cashMethodMessage = 'Leave the amount reported earlier blank if you count income when received.';

function feeHelp(commission: boolean, method: Business['commissionMethod'], ordinaryBusiness = false) {
  const start = ordinaryBusiness ? 'Include all fees' : `If you count income when earned, include all ${commission ? 'commissions' : 'fees'}`;
  const earned = start + ' earned in 2025, even if unpaid. Enter any part of the slips you reported in an earlier year separately. Do not count it again.';
  if (!commission) return method === 'cash' ? 'Check all fees received in 2025.' : earned;
  const received = 'If you count income when received, check all commissions received in 2025.';
  return method === 'cash' ? received : method === 'accrual' ? earned : `\n- ${received}\n- ${earned}`;
}

export function businessSlipReasons({ selfEmployment: entry, farming, t4aSlips }: TaxInput) {
  // MULTIPLE_BUSINESSES already stops this return. Do not assign earlier business fees to the farm.
  if (entry?.t4aReportedEarlier && farming) return [];
  const reasons = [];
  for (const box of ['box020', 'box048'] as const) {
    const total = slipTotal(t4aSlips, box);
    if (!total) continue;
    if (box === 'box048' && farming && 'method' in farming) {
      if (farming.agriPrograms) {
        // RC4060 p. 10. An accrual farm can have reported the entire slip in a prior year.
        if (farming.method === 'accrual') continue;
        // RC4060 p. 29. Custom feeding is in Total A. Codes 243, 246 and 576 can each round down by up to 50 cents.
        const received = ['9950', '9601', '9611', '9614', '9600'].reduce((sum, line) => sum + BigInt(farming.income[line] ?? ZERO), farming.income['9950'] ? 150n : 0n);
        if (total > received) reasons.push(reasonAt('t4aSlips', {
          code: 'T4A_048_SALES', cra: 'T4A box 048 and T1163 lines 9950, 9601, 9611, 9614 and 9600',
          message: "Include all T4A box 048 fees before GST/HST. Use 9601 for farm contract work, 9611 for farm trucking, 9614 for machine rentals, Total A for feeding other people's livestock and 9600 for other farm work with no separate line. BrightTax cannot combine a farm with a separate business.",
        }));
        continue;
      }
      if (total - BigInt(farming.t4aReportedEarlier ?? ZERO) > BigInt(farming.income['9601'] ?? ZERO)) reasons.push(reasonAt('t4aSlips', {
        code: 'T4A_048_SALES', cra: 'T4A box 048 and T2042 line 9601',
        message: 'Check your T4A slips and farm work on line 9601 before GST/HST. BrightTax cannot combine a farm with a separate business. ' + feeHelp(false, farming.method),
      }));
      continue;
    }
    const commission = box === 'box020';
    const name = commission ? '020' : '048';
    if (entry?.commissionSplit) {
      const split = entry.commissionSplit;
      const earlier = commission ? split.reportedEarlier : entry.t4aReportedEarlier;
      const sales = commission ? split.gross : entry.sales - split.gross;
      if (total - BigInt(earlier ?? ZERO) > BigInt(sales)) reasons.push(reasonAt('t4aSlips', {
        code: 'T4A_' + name + '_SALES', cra: 'T4A box ' + name + ' and T2125 line 8000',
        message: 'Check box ' + name + ' against ' + (commission ? 'gross commissions' : 'sales excluding commissions') +
          ' on line 8000. Leave out amounts already reported in an earlier year.',
      }));
      continue;
    }
    const matches = entry && (entry.kind === 'commission') === commission;
    if (!matches || total - BigInt(entry.t4aReportedEarlier ?? ZERO) > BigInt(entry.sales)) {
      const lead = matches ? 'Check your T4A slips and sales on line 8000 before GST/HST.'
        : commission ? 'T4A box 020 needs commission income.'
        : 'T4A box 048 needs business or professional income, or work done as a side activity of your farm.';
      const method = matches ? entry.commissionMethod : undefined;
      const closed = !commission && !entry
        ? ' If the business had no activity or costs in 2025 and you already reported these fees, enter the business with zero income and costs and the amount you reported earlier.' : '';
      reasons.push(reasonAt('t4aSlips', { code: 'T4A_' + name + '_SALES', cra: 'T4A box ' + name + ' and T2125 line 8000',
        message: lead + (commission && !method ? '' : ' ') + feeHelp(commission, method, !!matches && !commission) + closed }));
    }
  }
  return reasons;
}
