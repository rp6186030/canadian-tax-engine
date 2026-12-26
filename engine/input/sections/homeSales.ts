// Schedule 3 and T2091(IND) E (25). See docs/home-sale-2025.md for sources and scope.
import federal from '../../../data/2025/federal.json';
import { ZERO, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { UnsupportedReason, Warning } from '../types';

const types = ['home', 'personalLand', 'investmentLand'] as const;
const year = federal.year;
const prior = Number(federal.values.residencePriorYear.multiplier);
type SpouseTransfer = {
  readonly kind: 'death' | 'living';
  readonly yearTransferred: number;
  readonly joint: boolean;
  readonly principalYears: readonly number[];
  readonly rolloverConfirmed: boolean;
  readonly adjustedCostBase: Cents;
  readonly gainIsMine?: boolean;
};
export type HomeSale = {
  readonly index: number;
  readonly type: typeof types[number];
  readonly yearAcquired: number;
  readonly proceeds: Cents;
  readonly adjustedCostBase: Cents;
  readonly outlaysAndExpenses: Cents;
  readonly meetsConditions: boolean;
  readonly designatedYears: readonly number[];
  readonly designationConfirmed: boolean;
  readonly held365Days: boolean;
  readonly lifeEvents: readonly number[];
  readonly spouseTransfer?: SpouseTransfer;
};

export function designatedCount(s: HomeSale) {
  return s.designatedYears.length + (s.spouseTransfer?.principalYears.length ?? 0);
}

export function designationBox(sales: readonly HomeSale[]) {
  const designated = sales.filter(designatedCount);
  const [only] = designated;
  if (!only) return 0;
  if (designated.length > 1) return 3;
  return designatedCount(only) >= year - only.yearAcquired ? 1 : 2;
}

function numbers(reader: Reader, raw: unknown, field: string, first: number, last: number, seen: Set<number>) {
  const values: number[] = [];
  if (!Array.isArray(raw)) {
    reader.fail(field, 'Enter a list. Use an empty list for none.');
    return values;
  }
  for (let i = 0; i < raw.length; i++) {
    const value: unknown = Object.hasOwn(raw, i) ? raw[i] : undefined;
    if (typeof value !== 'number' || !Number.isInteger(value) || value < first || value > last || seen.has(value)) {
      reader.fail(`${field}[${i}]`, field.endsWith('.principalYears')
        ? 'Choose a year from the original purchase through the year before the transfer. Count each year once across all homes.'
        : last === year
        ? 'Choose a whole year you owned the home. You can designate only one home per year and enter each year once.'
        : 'Choose each applicable box from 1 to 9 once.');
    } else {
      values.push(value);
      seen.add(value);
    }
  }
  return values;
}

export const flippedProperty = (field: string) => reasonAt(field, {
  code: 'FLIPPED_PROPERTY', cra: 'Schedule 3, lines 17905 and 17906',
  message: 'Without a qualifying life event, this short ownership period means the flipping rule applies. Check business income on Form T2125.',
});

// Schedule 3 Part 1 applies to personal homes and rental housing alike.
export function readHolding(reader: Reader, obj: Readonly<Record<string, unknown>>, at: string, yearAcquired: number,
  housing: boolean, otherYear: boolean) {
  const recent = housing && yearAcquired >= year - 1;
  const held365Days = !recent || reader.boolean(obj, 'held365Days', at);
  if (!otherYear && yearAcquired === year && housing && held365Days) {
    reader.fail(at + '.held365Days', 'A home first owned and sold in 2025 cannot have been held for 365 consecutive days before the sale.');
  }
  const lifeEvents = held365Days === false
    ? numbers(reader, reader.get(obj, 'lifeEvents'), at + '.lifeEvents', 1, 9, new Set()) : [];
  for (const [key, applies] of Object.entries({ held365Days: recent, lifeEvents: held365Days === false })) {
    if (!applies && Object.hasOwn(obj, key)) reader.fail(at + '.' + key, 'Leave this field out. It does not apply to this sale.');
  }
  return { held365Days, lifeEvents };
}

// Folio S1-F3-C2, 2.69–2.72. Share one set across both lists and every property.
function transfer(reader: Reader, raw: unknown, at: string, start: number, end: number, years: Set<number>) {
  const obj = reader.object(raw, at, ['kind', 'yearTransferred', 'joint', 'principalYears',
    'rolloverConfirmed', 'adjustedCostBase', 'gainIsMine']);
  if (!obj) return;
  const kind = reader.choice(obj, 'kind', at, ['death', 'living'] as const);
  const yearTransferred = reader.integer(obj, 'yearTransferred', start, end,
    'Enter the year of death or transfer, from the original purchase year through the year of sale.', at);
  const joint = reader.boolean(obj, 'joint', at);
  const rolloverConfirmed = reader.boolean(obj, 'rolloverConfirmed', at);
  const adjustedCostBase = reader.optionalMoney(obj, 'adjustedCostBase', at);
  const gainIsMine = Object.hasOwn(obj, 'gainIsMine') ? reader.boolean(obj, 'gainIsMine', at) : undefined;
  if (!kind || !yearTransferred || joint === undefined || rolloverConfirmed === undefined) return;
  const principalYears = numbers(reader, reader.get(obj, 'principalYears'), at + '.principalYears', start, yearTransferred - 1, years);
  return { kind, yearTransferred, joint, principalYears, rolloverConfirmed, adjustedCostBase,
    ...gainIsMine !== undefined && { gainIsMine } };
}

const keys = ['type', 'yearAcquired', 'proceeds', 'adjustedCostBase', 'outlaysAndExpenses', 'meetsConditions'];
function read(reader: Reader, raw: unknown, path: string, otherYear: boolean): HomeSale[] | undefined {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of sales. Use an empty list for none.');
  const years = new Set<number>();
  const sales: HomeSale[] = [];
  const missing: string[] = [];
  for (let index = 0; index < raw.length; index++) {
    const at = `${path}[${index}]`;
    const obj = reader.object(Object.hasOwn(raw, index) ? raw[index] : undefined, at,
      [...keys, 'designatedYears', 'designationConfirmed', 'held365Days', 'lifeEvents', 'spouseTransfer']);
    if (!obj) continue;
    const type = reader.choice(obj, 'type', at, types);
    const yearAcquired = reader.integer(obj, 'yearAcquired', 1000, otherYear ? 9999 : year, 'Enter a four-digit year no later than 2025.', at);
    const proceeds = reader.requiredMoney(obj, 'proceeds', at);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', at);
    if (!type || !yearAcquired || proceeds === undefined || meetsConditions === undefined) continue;
    const home = type === 'home';
    const t = home && Object.hasOwn(obj, 'spouseTransfer')
      ? transfer(reader, obj.spouseTransfer, at + '.spouseTransfer', yearAcquired, otherYear ? 9999 : year, years) : undefined;
    const designatedYears = home ? numbers(reader, reader.get(obj, 'designatedYears'), at + '.designatedYears',
      t?.yearTransferred ?? yearAcquired, year, years) : [];
    const designated = designatedYears.length > 0 || !!t?.principalYears.length;
    const designationConfirmed = designated && reader.boolean(obj, 'designationConfirmed', at);
    const firstOwned = t && !t.joint ? t.yearTransferred : yearAcquired;
    const { held365Days, lifeEvents } = readHolding(reader, obj, at, firstOwned, home, otherYear);
    for (const [key, applies] of Object.entries({ spouseTransfer: home, designatedYears: home, designationConfirmed: designated })) {
      if (!applies && Object.hasOwn(obj, key)) reader.fail(at + '.' + key, 'Leave this field out. It does not apply to this sale.');
    }
    const cost = (key: string) => {
      if (!designated) return reader.requiredMoney(obj, key, at);
      const amount = reader.optionalMoney(obj, key, at);
      if (amount === null) missing.push(at + '.' + key);
      return amount ?? ZERO;
    };
    const adjustedCostBase = cost('adjustedCostBase');
    const outlaysAndExpenses = cost('outlaysAndExpenses');
    if (adjustedCostBase === undefined || outlaysAndExpenses === undefined || held365Days === undefined || designationConfirmed === undefined) continue;
    if (t?.adjustedCostBase === null) {
      const field = at + '.spouseTransfer.adjustedCostBase';
      if (designated) missing.push(field);
      else reader.fail(field, 'Enter the cost of the share you received. Enter "0.00" if it is zero.');
    }
    if (!proceeds && !adjustedCostBase && !t?.adjustedCostBase && !outlaysAndExpenses && !designated) continue;
    sales.push({ index, type, yearAcquired, proceeds, adjustedCostBase, outlaysAndExpenses,
      ...t && { spouseTransfer: { ...t, adjustedCostBase: t.adjustedCostBase ?? ZERO } },
      meetsConditions, designatedYears, designationConfirmed, held365Days, lifeEvents });
  }
  if (designationBox(sales) !== 1) {
    for (const field of missing) reader.fail(field, 'Form T2091 needs this amount. Enter "0.00" if it is zero.');
  }
  return sales;
}

export const homeSales: Section<readonly HomeSale[]> = {
  none: [], read,
  reasons(sales, path, person) {
    const reasons: UnsupportedReason[] = [];
    for (const s of sales) {
      const at = `${path}[${s.index}].`;
      if (s.yearAcquired <= prior) reasons.push(reasonAt(at + 'yearAcquired', {
        code: 'EARLY_PROPERTY', cra: 'T2091(IND), Section 2',
        message: 'BrightTax covers sales of property acquired after 1981. Earlier purchases may need historical values.',
      }));
      if (!s.meetsConditions) reasons.push(reasonAt(at + 'meetsConditions', {
        code: 'HOME_SALE_CONDITIONS', cra: 'Schedule 3 and Guide T4037',
        message: 'Check the sale conditions for this type of property. BrightTax cannot estimate a sale outside those conditions.',
      }));
      if (s.spouseTransfer && !s.spouseTransfer.joint && s.yearAcquired < person.birthYear) reasons.push(reasonAt(at + 'yearAcquired', {
        code: 'HOME_BEFORE_BIRTH', cra: 'Income Tax Folio S1-F3-C2, paragraphs 2.20 and 2.71',
        message: 'Your partner owned this home before you were born. The CRA counts an earlier year only if you lived in Canada that year, and does not say how to work out this case. Ask the CRA before you file.',
      }));
      else if (s.spouseTransfer && !s.spouseTransfer.rolloverConfirmed) reasons.push(reasonAt(at + 'spouseTransfer.rolloverConfirmed', {
        code: 'HOME_ROLLOVER', cra: 'Income Tax Folio S1-F3-C2, paragraphs 2.69 to 2.72',
        message: 'BrightTax needs one direct transfer from a spouse or partner at their tax cost. Check the transfer records and both ownership histories. A different cost or different years for two shares can change the gain.',
      }));
      if (designatedCount(s) && !s.designationConfirmed) reasons.push(reasonAt(at + 'designationConfirmed', {
        code: 'RESIDENCE_DESIGNATION', cra: 'T2091(IND), Section 1',
        message: 'BrightTax needs every point about the chosen years confirmed. Check which years qualify, whether your family designated another home, whether you acquired the property on December 31 and whether the lot is over 0.5 hectare. If the date or lot size is the problem, BrightTax cannot estimate this sale, but you may still qualify for the exemption. Do not remove the years just to get a number, because that taxes the whole gain. Check Guide T4037, chapter 6.',
      }));
      if (!s.held365Days && !s.lifeEvents.length) reasons.push(flippedProperty(at + 'lifeEvents'));
    }
    return reasons;
  },
  warnings(sales, field) {
    const notes: Warning[] = [];
    const hasDesignation = sales.some(designatedCount);
    for (const s of sales) {
      if (!s.spouseTransfer) continue;
      notes.push({ code: 'HOME_TRANSFER_RECORDS', field: `${field}[${s.index}].spouseTransfer`,
        message: 'Form T2091(IND) does not explain how to show a home received from a partner. Keep a note of the actual transfer year and how you combined the years for the home.'
          + (s.spouseTransfer.kind === 'living' ? ' Keep your partner’s Form T2091(IND) for any years they designated. Check with the CRA whether you need to submit it with yours.' : '') });
    }
    if (hasDesignation) notes.push({ code: 'REPORT_RESIDENCE', field,
      message: 'Report the sale on Schedule 3 even if the entire gain is exempt. Complete a separate Form T2091(IND) for each home you designate. Keep it if you file online. Sign it and attach it if you file on paper. If you missed or misstated a designation, ask the CRA about correcting it promptly. A late designation may carry a penalty.' });
    if (sales.some(s => s.type === 'home' && designatedCount(s) < year - s.yearAcquired + 1)) notes.push({
      code: 'CHECK_RESIDENCE_YEARS', field,
      message: 'Check your choice of years before filing. Designating more eligible years may reduce a gain, but your family cannot use those years for another home. The extra year may already cover the whole gain.' });
    else if (hasDesignation) notes.push({
      code: 'CHECK_RESIDENCE_YEARS', field,
      message: 'Your family cannot designate another home for any year you designated this home, even if you sell the other home later.' });
    return notes;
  },
  feeds: () => [],
};
