// Optional household estimates after filing. See docs/benefits-2025.md for the CRA conditions.
import type { Section } from '../section';

export const BENEFIT_QUESTIONS = {
  children: [
    'Which children will live with you or your partner in July 2026?',
    '- List each child under 19 at the end of June once, including children in shared custody. Leave the list empty if there are none.',
    '- Include your children and children who depend on either of you for support. Leave out children who live with you less than 40% of the time.',
    '- Check this list separately from your 2025 tax claims. Leave out names and the day of birth.',
    '- If you are unsure who counts, check with the CRA before asking for an estimate.',
  ].join('\n'),
  birthYear: 'What year was the child born? Enter four digits. Check the birth record if unsure.',
  birthMonth: 'What month was the child born? Enter 1 for January through 12 for December. Check the birth record if unsure.',
  sharedCustody: [
    'Does this child live with you and someone at another address about equally?',
    '- Answer yes for 40% to 60% of the time with you, including alternate weeks.',
    '- Answer no for more than 60% with you. Leave this child out for less than 40%.',
    '- If you are unsure or the arrangement is temporary, check with the CRA first.',
  ].join('\n'),
  disabilityTaxCredit: [
    'Has the CRA approved Form T2201 for this child for the months they qualify for the Canada child benefit?',
    '- Answer no if the child has no approval or is already 18 at the end of June 2026.',
    '- If approval covers only some months or you are unsure, check with the CRA before asking for an estimate.',
  ].join('\n'),
  meetsConditions: [
    'Are these statements true for your household? Skip any group that does not apply. Answer no if unsure.',
    'For everyone you count, including yourself',
    '- Each person lives in Canada for tax purposes at the end of the month before each payment and the start of the payment month.',
    '- Nobody is exempt from Canadian tax as a foreign official or as their relative or employee. Nobody is in prison or a similar institution for 90 days in a row or longer at those times.',
    '- You and any partner will file 2025 returns. Your marital status, residence, custody and other benefits stay the same through June 2027.',
    'For children on this list',
    '- Each child lives with you at those same times, including under shared custody. None has ever had a spouse or common-law partner or lived with a child of their own as a parent.',
    '- None is in foster care or under a child welfare agency’s responsibility. Kinship or close relationship care can qualify if no children’s special allowance is payable.',
    'For children under 18 at the end of June 2026',
    '- You or your partner take primary responsibility for their daily care, medical needs and child care while they live with you.',
    '- You or your partner meet one of these conditions for each payment.',
    '  - Canadian citizen, permanent resident or protected person with a positive decision. A refugee claim alone does not count.',
    '  - Registered or entitled to register under the Indian Act.',
    '  - Temporary resident who lived in Canada for the previous 18 months and holds a valid permit in month 19 that gives temporary resident status.',
    'If you are under 19 at the end of June 2026 and chose single for 2025',
    '- With children on the list, you have lived with your own child as a parent. With an empty list, you have never had a spouse or common-law partner or lived with your own child as a parent.',
  ].join('\n'),
};

export type BenefitChild = {
  readonly birthYear: number;
  readonly birthMonth: number;
  readonly sharedCustody: boolean;
  readonly disabilityTaxCredit: boolean;
};
export type Benefits = { readonly children: readonly BenefitChild[]; readonly meetsConditions: boolean };

export const benefits: Section<Benefits | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['children', 'meetsConditions']);
    if (!obj) return undefined;
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    const list = reader.get(obj, 'children');
    if (!Array.isArray(list)) return reader.fail(path + '.children', 'List the children or enter an empty list if you have none.');
    const children: BenefitChild[] = [];
    for (let i = 0; i < list.length; i++) {
      const field = `${path}.children[${i}]`;
      const child = reader.object(Object.hasOwn(list, i) ? list[i] : undefined, field,
        ['birthYear', 'birthMonth', 'sharedCustody', 'disabilityTaxCredit']);
      if (!child) return undefined;
      const birthYear = reader.integer(child, 'birthYear', 1000, 9999, 'Enter a four-digit year of birth.', field);
      const birthMonth = reader.integer(child, 'birthMonth', 1, 12, 'Enter the month of birth as a number from 1 to 12.', field);
      const sharedCustody = reader.boolean(child, 'sharedCustody', field);
      const disabilityTaxCredit = reader.boolean(child, 'disabilityTaxCredit', field);
      if (birthYear === undefined || birthMonth === undefined || sharedCustody === undefined || disabilityTaxCredit === undefined) return undefined;
      children.push({ birthYear, birthMonth, sharedCustody, disabilityTaxCredit });
    }
    return meetsConditions === undefined ? undefined : { children, meetsConditions };
  },
  // A benefit refusal must leave the tax estimate alone.
  reasons: () => [], warnings: () => [], feeds: () => [],
};
