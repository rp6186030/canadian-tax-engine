import { formatDollars } from '../../engine/money';
import type { ResultLine } from '../../engine/result';
import type { ScreenResult } from './estimate';
import { btn, div, el, h1, h2, p, row, tick } from './elements';

function workings(lines: readonly ResultLine[]) {
  return [...new Set(lines.map(l => l.ref.form))].map(form =>
    el('details', { class: 'form' }, el('summary', {}, form),
      ...lines.filter(l => l.ref.form === form).map(({ ref, value, working, label }) =>
        el('details', { 'data-form': form, 'data-part': ref.part ?? '', 'data-line': ref.line },
          el('summary', {}, el('span', {}, (ref.part ? ref.part + ' · ' : '') + 'Line ' + ref.line + ' · ' + label),
            el('strong', {}, value.kind === 'money' ? formatDollars(value.amount) : String(value.count))),
          p(working)))));
}

export function resultPage(result: ScreenResult, person: string) {
  if (result.status !== 'estimate') {
    const links = result.status === 'error' ? [p(result.message)] :
      (result.status === 'invalid' ? result.problems : result.reasons).map(({ page, box, message }) =>
        el('section', {}, p(message), btn('Check my entry', 'edit:' + page + ':' + box)));
    return [h1('BrightTax cannot estimate this'), ...links,
      p('BrightTax is not certified by the CRA and cannot file a return.')];
  }
  const { outcome, lines, benefits } = result;
  const breakdown = new Map([['42000','Federal tax'],['42100','CPP contributions'],['42800','Saskatchewan tax'],
    ['43500','Total payable'],['43700','Income tax deducted'],['44800','CPP overpayment'],
    ['45000','EI overpayment'],['48200','Total credits']]);
  const separate = benefits?.status === 'estimate' ? [h2('Separate benefit estimates'),
    p('July 2026 to June 2027 · These payments are separate from your tax refund.'),
    ...benefits.result.lines.flatMap(({ref, value}) => ref.line === 'Annual' && value.kind === 'money'
      ? [row(ref.form === 'CCB' ? 'Canada child benefit' : 'Canada Groceries and Essentials Benefit', formatDollars(value.amount))] : []),
    p(benefits.notice), p(benefits.filingNote), ...workings(benefits.result.lines)] : [];
  return [div('kicker', person ? person + '’s 2025 estimate' : 'Your estimate'),
    h1(outcome.kind === 'zero' ? 'No refund or balance owing' : outcome.kind === 'refund' ? 'Estimated refund' : 'Estimated balance owing'),
    ...(outcome.kind === 'zero' ? [] : [el('output', { class: 'total' }, formatDollars(outcome.amount))]),
    p(result.notice, 'notice'), h2('How it adds up'),
    ...lines.flatMap(({ ref, value }) => ref.form === 'T1' && breakdown.has(ref.line) && value.kind === 'money'
      ? [row(breakdown.get(ref.line) + ' · ' + ref.line, formatDollars(value.amount))] : []),
    ...separate, h2('Checklist'), el('ul', { class: 'result-list' }, ...result.checklist.map(item => el('li', {}, item.message))),
    el('section', { class: 'screen print-options' }, h2('Print your estimate'),
      tick('full', 'I want to print the full line-by-line workings.', false), btn('Print', 'print', 'outline')),
    div('workings', h2('Line by line'), ...workings(lines))];
}

export function nextSteps() {
  return [h1('What to do next'), p('BrightTax cannot file your return. It is not certified by the CRA.', 'lead'),
    h2('File your own return'),
    p('Use CRA-certified tax software or a paper return. Use the printed lines as a guide and check them against your slips and receipts. Do not send this estimate to the CRA.'),
    h2('2025 deadlines'), p('Most people had to file and pay by April 30, 2026.'),
    p('If you or your spouse or common-law partner ran a business, the usual filing deadline was June 15, 2026. It was April 30 if business expenses related mostly to a tax shelter investment. Payment was still due April 30.'),
    p('If you still need to file, file and pay as soon as you can. The CRA may charge a late-filing penalty and interest on unpaid amounts.'),
    el('a', { href: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals/filing-dates-tax-return.html',
      target: '_blank', rel: 'noreferrer' }, 'CRA · Filing and payment dates for 2025 (opens a new tab)')];
}
