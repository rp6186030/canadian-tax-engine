// T1 lines that add up entered amounts, with their printed labels (5000-R E (25)).
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
export const FED_LINES = {
  '24400': 'Canadian Armed Forces personnel and police deduction (box 43 of all T4 slips)',
  '24900': 'Security options deductions (boxes 39, 41, 91 and 92 of all T4 slips or see Form T1212)',
  '10120': 'Commissions included on line 10100 (box 42 of all T4 slips)',
  '22900': 'Other employment expenses (see Guide T4044)',
  '10100': 'Employment income (box 14 of all T4 slips)',
  '11300': 'Old age security (OAS) pension (box 18 of the T4A(OAS) slip)',
  '23200': 'Other deductions (specify):',
  '12500': 'Registered disability savings plan (RDSP) income (box 131 of the T4A slip)',
  '12905': 'Taxable first home savings account (FHSA) income (see the T4FHSA slip)',
  '12906': 'Taxable FHSA income – other (see the T4FHSA slip)',
  '13000': 'Other income (specify):',
  '14400': "Workers' compensation benefits (box 10 of the T5007 slip)",
  '14500': 'Social assistance payments',
  '20600': 'Pension adjustment (box 52 of all T4 slips and box 034 of all T4A slips)',
  '20700': 'Registered pension plan (RPP) deduction (box 20 of all T4 slips and box 032 of all T4A slips)',
  '21200': 'Annual union, professional, or like dues (receipts and box 44 of all T4 slips)',
  '43700': 'Total income tax deducted (amounts from all Canadian slips)',
} as const;
export type FedLine = keyof typeof FED_LINES;
