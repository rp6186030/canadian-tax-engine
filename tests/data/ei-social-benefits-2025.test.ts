// T4E (25), page 1, visually checked 2026-12-23. The threshold also appears on
// 5000-R E (25) page 4 and 5000-D1 E (25) page 2, above line 23500.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
const source = {
  url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf',
  form: 'T4E (25)', dateChecked: '2026-12-23',
};

test('T4E repayment chart starts above $82,125 and takes 30% of line 3', () => {
  expect(values['eiRepaymentThreshold']).toMatchObject({
    kind: 'amount', amount: 8_212_500,
    source: { ...source, location: 'Page 1, Repayment chart, opening condition and line 2' },
  });
  expect(values['eiRepaymentRate']).toMatchObject({
    kind: 'rate', rate: { text: '30%', numerator: 30n, denominator: 100n },
    source: { ...source, location: 'Page 1, Repayment chart, box 7 condition and line 4' },
  });
});

test('the CRA also accepts zero in the T4E repayment rate field', () => {
  expect(values['eiNoRepaymentRate']).toMatchObject({
    kind: 'rate', rate: { text: '0%', numerator: 0n, denominator: 100n },
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/itavp/covidt4eq-en.pdf',
      form: 'CRA Employment and other benefits (February 2025)',
      location: 'Page 3, T4E, Repayment rate field', dateChecked: '2026-12-23',
    },
  });
});
