// T2036 E (25), notes 1–4. Saskatchewan, one jurisdiction. T691 Part 4 applies when minimum tax is due.
import type { Draft, LineCalculation } from '../draft';
import { creditNetIncome, taxShare } from '../federal/foreign-income';
import { show, worksheet } from '../federal/worksheet';
import { add, minCents, subtract } from '../money';

export function saskatchewanForeignCredit(): LineCalculation {
  return (draft: Draft) => {
    if (!draft.find('T1', '40500')) return null;
    const net = creditNetIncome(draft);
    const tax = draft.get('SK428', '69');
    const claims = draft.lines.filter(({ ref }) => ref.form === 'T2209' && ref.line === '3');
    const special = draft.lines.some(l => l.ref.form === 'T691' && l.ref.part === 'Part 4')
      ? draft.get('T691', '11', 'Part 4') : null;
    const credits = claims.map(({ ref }) => {
      const sheet = worksheet(draft.taxYear, 'T2036', ref.part, draft.lines);
      const paid = draft.get('T2209', '43100', ref.part);
      const federal = draft.get('T2209', '3', ref.part);
      const income = draft.get('T2209', '43300', ref.part);
      const row1 = sheet.money('1', 'Enter the amount from line 1 of Form T2209.', paid.amount, 'Form T2209 line 43100', [paid]);
      const row2 = sheet.money('2', 'Enter the amount from line 3 of Form T2209, unless you have to pay minimum tax.(1)',
        special && claims.length === 1 ? special.amount : federal.amount,
        !special ? 'Form T2209 line 3' : claims.length === 1 ? 'Form T691 Part 4 line 11'
          : 'Form T2209 line 3 for this country. The total equals Form T691 Part 4 line 11',
        !special ? [federal] : claims.length === 1 ? [special] : [federal, special]);
      const row3 = sheet.money('3', 'Line 1 minus line 2', subtract(row1.amount, row2.amount),
        `${show(row1.amount)} minus ${show(row2.amount)}`, [row1, row2]);
      const share = taxShare(income, net, tax.amount);
      const row4 = sheet.money('4', 'Line 4', share.amount, share.working, [income, ...net.sources, tax]);
      return sheet.money('5', 'Provincial or territorial foreign tax credit', minCents(row3.amount, row4.amount),
        `Lesser of ${show(row3.amount)} and ${show(row4.amount)}`, [row3, row4]);
    });
    return worksheet(draft.taxYear, 'SK428', undefined, draft.lines).money('70', 'Provincial foreign tax credit (complete Form T2036)',
      minCents(add(...credits.map(x => x.amount)), tax.amount),
      `Form T2036 line 5 amounts: ${credits.map(x => show(x.amount)).join(' + ')}, limited to line 69, ${show(tax.amount)}`, [...credits, tax]);
  };
}
