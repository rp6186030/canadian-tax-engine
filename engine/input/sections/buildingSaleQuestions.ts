import federal from '../../../data/2025/federal.json';

// Calculation A, line 5 is the same test for a rental or farm building.
export function earlierLandGains(guide: 'T4002' | 'T4036') {
  const years = guide === 'T4002' ? federal.values.farmLandGainYears : federal.values.rentalLandGainYears;
  return 'In the ' + years.multiplier + ' years before this sale, neither I nor anyone connected to me had a gain on a transfer of this land to me or someone connected to me. Count changes of use. Check Guide ' + guide + ', Calculation A, line 5 if unsure.';
}
