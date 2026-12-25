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

// Schedule 9 lines 1-4 and P113, "Gifts made to registered charities and other qualified donees".
// CRA list checked 2026-12-23; registration must permit receipts for the gift concerned.
export const DONATION_RECIPIENTS_QUESTION = [
  'Charities: registered charities, registered Canadian amateur athletic associations, registered journalism organizations, and registered housing corporations resident in Canada set up only to provide low-cost housing for older people.',
  'Governments: Canada, a province or territory; registered Canadian municipalities; and registered municipal or public bodies performing government functions in Canada.',
  'Foreign universities: the university must be registered with the CRA and ordinarily have students from Canada. An overseas university receipt alone is not enough.',
  'United Nations and foreign charities: the United Nations and its agencies, or a registered foreign charity that has received a gift from the Government of Canada.',
  'Check registration and whether the organization could issue a receipt for your gift on the CRA lists: https://www.canada.ca/en/revenue-agency/services/charities-giving/list-charities/list-charities-other-qualified-donees.html . Canada, provinces, territories, and the United Nations and its agencies qualify without appearing on those lists.',
].join('\n');
export const DONATIONS_QUESTION =
  'Enter the eligible amounts you choose to claim for 2025 from official receipts, slips or certificates, after any benefit received in return. Include gifts you or your spouse or common-law partner made to the eligible recipients described above. Claim each amount only once across both returns. Include unused gifts from the previous five years, or ten years for ecological gifts, only while they are still eligible. Use older gifts before current gifts. Do not include anything already claimed, including January or February 2025 gifts claimed on your 2024 return. Do not enter your own T4 box 46 again. It is added automatically.';
// Gift-year recipient rules: Finance Canada, ITA 118.1(1), "total ecological gifts".
// 2014 text, paragraph (b): https://fin.canada.ca/drleg-apl/2014/ita-lir-0814-l-eng.html
// 2017 amendments, clause 43: https://fin.canada.ca/drleg-apl/2017/bia-leb-1017-n-eng.html
// Checked 2026-12-23. The municipal approval requirement and private-foundation exclusion
// apply AFTER March 21, 2017; applying them to every carryforward would reject eligible gifts.
export const ECOLOGICAL_AND_CULTURAL_QUESTION = [
  'Enter only unused eligible ecological or cultural gifts from earlier years that you choose to claim now. Cultural gifts can be carried forward for five years and ecological gifts for ten years.',
  'Cultural gifts must be certified by the Canadian Cultural Property Export Review Board and given to a Canadian institution or public authority designated by the Minister of Canadian Heritage at the time of the gift.',
  'For ecological gifts, the Minister of Environment and Climate Change Canada or their designated person must certify that the land is ecologically sensitive and important to preserving Canada\'s environmental heritage. The Minister must determine its value. Keep the certificates and use the certified eligible amount.',
  'The ecological recipient must be Canada, a province or territory; a Canadian municipality or municipal or public body performing government functions in Canada; or an eligible registered charity. For a charity, protecting Canada\'s environmental heritage must be one of its main purposes in the Minister\'s opinion. The Minister or their designated person must have approved that charity for the gift.',
  'For gifts made on or before March 21, 2017, including gifts made in 2015, a municipality or municipal or public body does not need the later gift-specific approval. A private foundation may qualify if it meets the registered-charity conditions above.',
  'For gifts made on or after March 22, 2017, the Minister or their designated person must also have approved the gift to a municipality or municipal or public body. A private foundation cannot qualify for these gifts.',
  'A gift of capital property in 2025, including ecological land or cultural property, is not covered yet because its disposition may affect other tax calculations. If you cannot confirm the rules for the year of your gift, answer yes to the stop question below.',
].join('\n');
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

// Representation limit, not a CRA limit. Check before any Schedule 9 addition, using exact
// integers, and never count the old ecological subset a second time. Called after all fields
// have parsed successfully, because this check needs both the claim and every payroll slip.
export function checkDonationTotals(reader: Reader, claim: DonationsInput | null, slips: readonly { readonly box46: Cents }[]): void {
  const amounts = [
    ...DONATION_FIELDS.filter(key => key !== 'ecologicalFeb2014To2015')
      .map(key => ({ amount: claim?.[key] ?? ZERO, field: `donations.${key}` })),
    ...slips.map((slip, index) => ({ amount: slip.box46, field: `t4Slips[${index}].box46` })),
  ];
  let total = 0n;
  for (const { amount, field } of amounts) {
    total += BigInt(amount);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      reader.fail(field, 'The combined donations and T4 box 46 amounts are too large. Check the entries.');
      return;
    }
  }
}

export const donations: Section<DonationsInput | null> = {
  none: null,
  read,
  reasons: () => [], // The required donations question checks conditions, including current property gifts.
  warnings: (value, path) => value !== null && DONATION_FIELDS.some(key => value[key] > ZERO)
    ? [{ code: 'DONATIONS_CARRYFORWARD', field: path, message: DONATIONS_CARRYFORWARD_WARNING }] : [],
  feeds: () => [], // Schedule 9 works out T1 line 34900.
};
