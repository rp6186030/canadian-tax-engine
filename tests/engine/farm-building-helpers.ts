import { interest, parcel, z } from './farm-land-helpers';

export const building = { yearAcquired: 2002, landSale: 1, qualified: 'yes', capitalCost: '100000.00',
  proceeds: '80000.00', sellingExpenses: '1000.00' };
export const land = { ...parcel, proceeds: '25000.00', adjustedCostBase: '20000.00', outlaysAndExpenses: z };
export const farm = { method: 'accrual', agriPrograms: false, income: {}, expenses: {}, inventory: null,
  homeOffice: null, meetsConditions: true, lossType: 'main' };
export const row = (sale: object = {}, changes: object = {}) => ({
  class: '6', openingUcc: '90000.00', additions: z, dispositions: [{ ...building, ...sale }],
  hasPropertyAtYearEnd: false, claim: null, ...changes,
});
export const entries = (classes: unknown[] = [row()], parcels: unknown[] = [land]) => ({
  ...interest('36000.00'), farming: farm, farmLandSales: parcels, farmCca: { classes, days: 365, meetsConditions: true },
});
