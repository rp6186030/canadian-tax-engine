// Form T929 E (24), the edition linked for 2025. See docs/disability-supports-2025.md.
import type { Cents } from '../../money';
import { reasonAt, type Section } from '../section';

export const DISABILITY_SUPPORTS_URL = 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21500-disability-supports-deduction.html';
export const DISABILITY_SUPPORTS_HELP = [
  'Check only what you paid for. Follow the CRA link for the exact rules for each item.',
  'Prescription from a medical practitioner',
  '- Alternative input device or digital pen if a physical or mental impairment makes it hard to use a computer.',
  '- Bed positioning device or ergonomic work chair for a severe and prolonged physical impairment. Include a related assessment by an ergonomic assessment business.',
  '- Mobile computer cart for a severe and prolonged physical impairment.',
  '- Bliss symbol board or similar communication device for a speech impairment.',
  '- Braille note-taker if you are blind. For computer use if you are blind, include a braille printer, synthetic speech system, large print display or similar device.',
  '- Device or software to read print if you are blind or have a severe learning disability.',
  '- Electronic speech synthesizer with a portable keyboard if you cannot speak.',
  '- Memory or organizational aids for a mental impairment.',
  '- Low-vision navigation device for a visual impairment.',
  '- Optical scanner or similar device to read print if you are blind.',
  '- Page turner if a severe and prolonged impairment markedly limits use of your arms or hands.',
  '- Specially trained service animal. Check the CRA list for qualifying impairments and costs.',
  '- Teletypewriter or similar device for calls if you are deaf or cannot speak.',
  'Written certification from a medical practitioner',
  '- Job coaching for a severe and prolonged physical or mental impairment. Exclude job placement and career counselling.',
  '- Note-taking for a physical or mental impairment.',
  '- Reading services if you are blind or have a severe learning disability.',
  '- For those three services, pay someone in the business of providing the service.',
  '- Talking textbooks for a perceptual disability while enrolled at a Canadian secondary school or a designated educational institution.',
  '- Tutoring in addition to your main education for a learning disability or mental impairment. The tutor must normally offer these services to unrelated people.',
  '- Voice recognition software needed because of a physical impairment.',
  'No prescription or written certification',
  '- Deaf-blind intervening services if you are blind and profoundly deaf.',
  '- Real-time captioning or sign language interpretation for a speech or hearing impairment.',
  '- For both, pay someone in the business of providing the service.',
  'Attendant care',
  '- The attendant was at least 18 and was not your spouse or common-law partner.',
  '- For part-time care, you must qualify for the disability tax credit.',
  '- For full-time care, you can qualify through that credit or a medical practitioner’s written certification. The certification must say your impairment makes you depend on others for personal care, likely indefinitely, and you need a full-time attendant.',
  '- Use care provided in Canada. If you lived abroad but stayed a Canadian resident for tax purposes, check the CRA exceptions for care, school and receipts before answering.',
].join('\n');

export const DISABILITY_SUPPORTS_QUESTIONS = {
  paid: [
    'How much did you pay in 2025 for your own disability supports?',
    '- Choose no claim to skip this section. If unsure, check the expense list before continuing.',
    '- Enter the total for Form T929, column 2, before reimbursements. Enter 0.00 if none.',
    '- You can split an eligible expense between lines 21500 and 33099. Leave out the part anyone claims as a medical expense on line 33099 or 33199.',
    '- If you have T4 pay but no medical expenses, enter 0.00 for line 33099 and answer the wage-loss question there.',
  ].join('\n'),
  reimbursed: [
    'How much non-taxable help did anyone receive or have the right to receive for the costs you entered?',
    '- Include insurance, refunds and other assistance in column 3, even if payment is still pending.',
    '- Leave out help if someone included it in income and could not deduct it when working out taxable income.',
    '- Enter 0.00 if none. If unsure, check with the payer or the CRA.',
  ].join('\n'),
  schoolWeeks: [
    'How many weeks in 2025 did you attend a designated educational institution or a secondary school where you were enrolled in an educational program?',
    '- Count each week once, even if you also worked. Enter 0 if none.',
    '- If unsure, check your attendance records or ask the school before continuing.',
  ].join('\n'),
  meetsConditions: [
    'Do all the following statements apply to the expenses you entered? Answer no if unsure.',
    '- I had a physical or mental impairment. I paid for these supports for myself in 2025.',
    '- Each support let me do at least one of the following.',
    '  - Work as an employee or hold an office.',
    '  - Run a business on my own or as an active partner.',
    '  - Attend a designated educational institution or a secondary school where I was enrolled in an educational program.',
    '  - Do research or similar work for which I received a grant.',
    '- Each expense meets the CRA rules in the list. I have the documents required for each one.',
    '- My receipts show who I paid. If I paid an individual for attendant care, their receipt shows their social insurance number unless the CRA exception for care abroad applies. Do not enter personal details here.',
    '- I included all non-taxable help received or due. Nobody is claiming the same dollars as medical expenses on line 33099 or 33199.',
  ].join('\n'),
  otherEarnedIncome: [
    'Did you receive any of these payments in 2025? Answer yes if unsure.',
    '- An earnings supplement from a project sponsored by a government in Canada to encourage employment.',
    '- Financial support under Part II of the Employment Insurance Act or a similar program.',
    '- Support from a program that replaces income in a similar way to employment insurance.',
    '- Federal, provincial or territorial COVID-19 payments reported on a T4A or T4E.',
    'Answer no for ordinary EI benefits alone. If you have a T4E, check the program behind boxes 17 and 33. BrightTax cannot tell which payments count from those boxes alone.',
  ].join('\n'),
};

type Supports = {
  readonly paid: Cents;
  readonly reimbursed: Cents;
  readonly schoolWeeks: number;
  readonly meetsConditions: boolean;
  readonly otherEarnedIncome: boolean;
};

export const disabilitySupports: Section<Supports | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, Object.keys(DISABILITY_SUPPORTS_QUESTIONS));
    if (!obj) return undefined;
    const paid = reader.requiredMoney(obj, 'paid', path);
    const reimbursed = reader.requiredMoney(obj, 'reimbursed', path);
    // Calendar input bound, allowing partial weeks at both ends of 2025.
    const schoolWeeks = reader.integer(obj, 'schoolWeeks', 0, 53, 'Enter a whole number of weeks from 0 to 53.', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    const otherEarnedIncome = reader.boolean(obj, 'otherEarnedIncome', path);
    if (paid === undefined || reimbursed === undefined || schoolWeeks === undefined
      || meetsConditions === undefined || otherEarnedIncome === undefined) return undefined;
    if (!otherYear && reimbursed > paid) return reader.fail(path + '.reimbursed',
      'Include only the help for the costs entered here. It cannot exceed the amount you paid.');
    return paid === reimbursed ? null : { paid, reimbursed, schoolWeeks, meetsConditions, otherEarnedIncome };
  },
  reasons: (claim, path) => !claim ? [] : [
    ...(!claim.meetsConditions ? [reasonAt(path + '.meetsConditions', {
      code: 'DISABILITY_SUPPORTS_CONDITIONS', cra: 'Form T929, page 2',
      message: 'Check the eligible expenses, reimbursements and receipts for your disability supports. Confirm the conditions or choose no claim.',
    })] : []),
    ...(claim.otherEarnedIncome ? [reasonAt(path + '.otherEarnedIncome', {
      code: 'DISABILITY_SUPPORTS_INCOME', cra: 'Form T929, line 4',
      message: 'BrightTax cannot tell how much of your program support, earnings supplements or COVID-19 payments counts as earned income. Check Form T929 before claiming.',
    })] : []),
  ],
  warnings: () => [],
  feeds: () => [],
};
