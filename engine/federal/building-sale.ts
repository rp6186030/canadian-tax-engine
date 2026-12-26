// T4002 and T4036 Chapter 4, RC4060 p.85. See docs/farm-building-2025.md.
import { floorAtZero, maxCents, minCents, subtract, ZERO, type Cents } from '../money';
import { ccaTotal } from './cca';
import { show, type Source, type Worksheet } from './worksheet';

type Building = { path: string; proceeds: Cents; capitalCost: Cents };
type Land = { proceeds: Cents; adjustedCostBase: Cents };

// Keep the prices used for sale validation and the printed worksheet together.
// With no earlier gains, line 6 is the land's adjusted cost base.
export function calculationAAmounts(s: Building, parcel: Land, cost: Cents, total: Cents) {
  const seven = minCents(parcel.proceeds, parcel.adjustedCostBase);
  const eight = floorAtZero(subtract(total, seven));
  const eleven = minCents(cost, s.capitalCost);
  const twelve = maxCents(s.proceeds, eleven);
  const asset = minCents(eight, twelve);
  return { seven, eight, eleven, twelve, asset, land: subtract(total, asset) };
}

// The caller has checked both thresholds and the conditions confirm zero earlier gains.
export function calculationA(sheet: Worksheet, s: Building, parcel: Land, landPath: string,
  field: string, cost: Cents, pool: Source[]) {
  const agri = sheet.form === 'T1175';
  const rental = sheet.form === 'T776';
  const input = (key: string) => ({ input: s.path + '.' + key });
  const confirmed = rental ? input('meetsConditions') : { input: 'farmCca.meetsConditions' };
  const links = rental ? [] : [input('landSale'), { input: landPath + '.meetsConditions' }];
  const a = sheet.money('1', 'FMV of the building when you disposed of it', s.proceeds,
    'Your share of the building price at market value', [input('proceeds'), confirmed]);
  const b = sheet.money('2', 'FMV of the land just before you disposed of it', parcel.proceeds,
    'Your share of the land price at market value', [{ input: landPath + '.proceeds' }, ...links, confirmed]);
  const total = sheet.money('3', 'Line 1 plus line 2', ccaTotal([a, b], s.path),
    show(a.amount) + ' + ' + show(b.amount), [a, b]);
  const acb = sheet.money('4', agri ? 'Seller’s adjusted cost base of the land' : "Seller's adjusted cost base of the land", parcel.adjustedCostBase,
    'Your share of the land cost after adjustments', [{ input: landPath + '.adjustedCostBase' }]);
  const earlier = 'Total capital gains (without reserves) from any disposition of the land (such as a change in use) by you, or by a person not dealing at arm’s length with you, in the three-year period before you disposed of the building, to you or to another person not dealing at arm’s length with you';
  const prior = sheet.money('5', sheet.form === 'T2042' ? earlier.replaceAll('’', "'") : earlier,
    ZERO, 'No earlier gains covered by this rule', [confirmed, { jurisdiction: 'federal', rateId: rental ? 'rentalLandGainYears' : 'farmLandGainYears' }]);
  const six = sheet.money('6', agri ? 'Line 4 minus line 5 (if negative, enter “0”)' : 'Line 4 minus line 5 (if negative, enter "0")', acb.amount, 'Line 5 is zero', [acb, prior]);
  const amounts = calculationAAmounts(s, parcel, cost, total.amount);
  const seven = sheet.money('7', !agri ? 'Line 2 or line 6, (whichever amount is less)' : 'Line 2 or line 6, whichever amount is less', amounts.seven,
    'Lesser of the land price and line 6', [b, six]);
  const eight = sheet.money('8', agri ? 'Line 3 minus line 7 (if negative, enter “0”)' : 'Line 3 minus line 7 (if negative, enter "0")', amounts.eight,
    'Combined price minus line 7, not below zero', [total, seven]);
  const nine = sheet.money('9', 'Cost amount of the building just before you disposed of it', cost,
    pool.length ? 'Opening UCC plus additions, times building cost divided by class cost, rounded to cents' : 'Opening UCC plus additions',
    [{ input: field + '.openingUcc' }, { input: field + '.additions' }, { input: field + '.hasPropertyAtYearEnd' },
      ...pool]);
  const ten = sheet.money('10', 'Capital cost of the building just before you disposed of it', s.capitalCost,
    'Building cost before depreciation', [input('capitalCost')]);
  const eleven = sheet.money('11', 'Line 9 or line 10, whichever amount is less', amounts.eleven,
    'Lesser of cost amount and capital cost', [nine, ten]);
  const twelve = sheet.money('12', 'Line 1 or line 11, whichever amount is more', amounts.twelve,
    'Greater of building price and line 11', [a, eleven]);
  const asset = sheet.money('13', 'Deemed proceeds of disposition of the building', amounts.asset,
    'Lesser of lines 8 and 12', [eight, twelve]);
  const combined = sheet.money('14', agri ? 'Proceeds of disposition of the land and the building' : 'Proceeds of disposition of the land and building', total.amount, 'Combined price at market value', [total]);
  const moved = sheet.money('15', 'Amount from line 13', asset.amount, 'Deemed building price', [asset]);
  const land = sheet.money('16', 'Deemed proceeds of disposition of the land', amounts.land,
    'Line 14 minus line 15', [combined, moved]);
  return { asset, land };
}
