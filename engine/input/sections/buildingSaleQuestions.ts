import federal from '../../../data/2025/federal.json';

// Folio S3-F4-C1, paragraphs 1.88 and 1.90.
export const connectedLandSale = 'No one connected to me sold any of the land needed to use the building in 2025.';

export function classCostStatement(number: string) {
  return 'Class ' + number + ". I checked whether the depreciation cost of any item in this class was limited because I got it from a relative, a connected business or anyone else I did not deal with at arm's length, or because I changed how I used it. I checked items I sold and items I kept. None of those limits applies.";
}

// Calculation A, line 5 is the same test for a rental or farm building.
export function earlierLandGains(guide: 'T4002' | 'T4036') {
  const years = guide === 'T4002' ? federal.values.farmLandGainYears : federal.values.rentalLandGainYears;
  return 'In the ' + years.multiplier + ' years before this sale, neither I nor anyone connected to me had a gain on a transfer of this land to me or someone connected to me. Count changes of use. Check Guide ' + guide + ', Calculation A, line 5 if unsure.';
}
