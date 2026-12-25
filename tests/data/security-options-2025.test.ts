import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

test('T1212 E (25) opening paragraph and footnote (1)', () => {
  const source = {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1212/t1212-25e.pdf',
    form: 'T1212 E (25)', dateChecked: '2026-12-25', location: 'Opening instructions, first paragraph',
  };
  expect(federal.values['deferredOptionsAfter']).toMatchObject({ kind: 'date', date: '2000-02-27', source });
  expect(federal.values['deferredOptionsUntil']).toMatchObject({ kind: 'date', date: '2010-03-04', source });
  expect(federal.values['deferredOptionsRate']).toMatchObject({ kind: 'rate', rate: '50%',
    source: { ...source, location: 'Footnote (1), line 2 to T1 line 24900' } });
  expect(federal.values.minimumTaxAddBackRate).toMatchObject({ kind: 'rate', rate: '50%',
    source: { form: 'T691 E (25)', location: 'Page 4, Part 1, line 79' } });
});
