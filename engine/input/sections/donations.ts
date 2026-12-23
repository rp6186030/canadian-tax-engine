// Schedule 9 E (25), both pages, and P113 (E) Rev. 25, checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf
// https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/p113/p113-gifts-income-tax.html
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Section } from '../section';

export const DONATION_FIELDS = [
  'charities', 'governments', 'foreignUniversities', 'unitedNationsAndForeignCharities',
  'ecologicalAndCultural', 'ecologicalFeb2014To2015',
] as const;
export type DonationsInput = Readonly<Record<(typeof DONATION_FIELDS)[number], Cents>>;

export const DONATIONS_QUESTION =
  'Enter the eligible amounts you choose to claim for 2025 from your official receipts, slips or certificates, after any benefit you received in return. These must be your own gifts to qualified donees in the categories shown. Include unused gifts from the previous five years, or ten years for ecological gifts, only while they are still eligible. Use older gifts before current gifts. Do not include anything already claimed, including January or February 2025 gifts claimed on your 2024 return. Do not enter T4 box 46 again: it is added automatically.';
export const ECOLOGICAL_AND_CULTURAL_QUESTION =
  'Enter only unused eligible ecological or cultural gifts from earlier years that you choose to claim now. Cultural gifts must be certified by the Canadian Cultural Property Export Review Board and given to an institution or public authority designated at the time of the gift. Ecological gifts need environmental certification and value determination by the Minister of Environment and Climate Change Canada or their designated person. The recipient must be the Government of Canada, a province or territory, or an approved Canadian municipality, public body performing government functions, or registered charity. A private foundation is not eligible. Use the certified eligible amount and keep the certificate. Cultural gifts can be carried forward for five years and ecological gifts for ten years. A gift of capital property in 2025, including ecological land or cultural property, is not covered yet because its disposition may affect other tax calculations.';
export const ECOLOGICAL_FEB_2014_TO_2015_QUESTION =
  'Of the ecological and cultural amount above, how much is an unused eligible ecological gift made after February 10, 2014 and before 2016? Include only amounts still within the ten-year carryforward period for 2025. A 2014 gift is outside that period for a 2025 claim. This is part of the amount above, not an extra gift.';
export const DONATIONS_CARRYFORWARD_WARNING =
  'Donation credits are not refundable. Claiming more than you can use against tax now may waste the credit. You can keep unclaimed eligible gifts for a later year within the five-year carryforward period, or ten years for ecological gifts. Keep a record of what you claim and what remains.';

function read(reader: Reader, raw: unknown, path: string): DonationsInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you have no donation claim beyond your T4 slips.');
  const obj = reader.object(raw, path, DONATION_FIELDS);
  if (obj === undefined) return undefined;
  const amounts = DONATION_FIELDS.map(key => reader.requiredMoney(obj, key, path));
  if (amounts.some(amount => amount === undefined)) return undefined;
  const value = Object.fromEntries(DONATION_FIELDS.map((key, index) => [key, amounts[index]])) as DonationsInput;
  if (value.ecologicalFeb2014To2015 > value.ecologicalAndCultural) {
    return reader.fail(join(path, 'ecologicalFeb2014To2015'), 'This part cannot be more than the total ecological and cultural gifts.');
  }
  return value;
}

export const donations: Section<DonationsInput | null> = {
  none: null,
  read,
  reasons: () => [], // The required donations question checks conditions, including current property gifts.
  warnings: (value, path) => value !== null && DONATION_FIELDS.some(key => value[key] > ZERO)
    ? [{ code: 'DONATIONS_CARRYFORWARD', field: path, message: DONATIONS_CARRYFORWARD_WARNING }] : [],
  feeds: () => [], // Schedule 9 works out T1 line 34900.
};
