import { formatDollars } from '../../engine/money';
import type { ResultLine } from '../../engine/result';
import { locate, type ScreenResult } from './estimate';
import { premiums } from './claims';
import type { Employee } from './employee';
import { coupled, earlierClaimLimit, omittedTransfer } from './family';
import { officialURL } from './labels';
import { btn, div, el, h1, h2, p, row, tick } from './elements';

const forms: Record<string, string> = {
  'Schedule 5':'Schedule 5 · Partner and dependant claims', 'Schedule 2':'Schedule 2 · Transfers from your partner',
  'Schedule SK(S2)':'Schedule SK(S2) · Saskatchewan transfers from your partner',
  T929:'T929 · Disability supports deduction', T778:'T778 · Child care expenses', 'Schedule 6':'Schedule 6 · Canada workers benefit',
  S7: 'Schedule 7 · RRSP contributions', 'Schedule 3': 'Schedule 3 · Capital gains', T4E: 'T4E · EI repayment',
  T2209: 'T2209 · Federal foreign tax credits', T2036: 'T2036 · Provincial foreign tax credit',
  T1: 'T1 · Personal tax return', SK428: 'SK428 · Saskatchewan tax',
  S8: 'Schedule 8 · CPP contributions', T2204: 'T2204 · EI overpayment',
  '5000-D1': '5000-D1 · Federal worksheet', '5008-D': '5008-D · Saskatchewan worksheet',
  'Schedule 11': 'Schedule 11 · Tuition and Canada training credit', 'Schedule SK(S11)': 'Schedule SK(S11) · Saskatchewan tuition',
  'Schedule 9': 'Schedule 9 · Donations and gifts', T691: 'T691 · Alternative minimum tax',
  CCB: 'CCB · Canada Child Benefit', CGEB: 'CGEB · Canada Groceries and Essentials Benefit',
};

function workings(lines: readonly ResultLine[]) {
  return [...new Set(lines.map(l => l.ref.form))].map(form =>
    el('details', { class: 'form' }, el('summary', {}, forms[form] ?? form),
      ...lines.filter(l => l.ref.form === form).map(({ ref, value, working, label }) =>
        el('details', { 'data-form': form, 'data-part': ref.part ?? '', 'data-line': ref.line },
          el('summary', {}, el('span', {}, (ref.part ? ref.part + ' · ' : '') + 'Line ' + ref.line + ' · ' + label),
            el('strong', {}, value.kind === 'money' ? formatDollars(value.amount) : String(value.count))),
          p(working)))));
}

export function resultPage(result: ScreenResult, person: string, s: Employee) {
  const d = s.draft;
  const omittedPremiums = !!premiums(d,false).length;
  const empty = !s.chosen.length;
  const children = d.values['benefits.hasChildren'] === 'true';
  const skipBenefits = s.chosen.includes('benefits') && d.values['benefits.skip'] === 'true';
  const skippedQuestion = d.values['benefits.skippedQuestion'];
  const benefitIssue = (reason: {field:string; code:string; message:string}) => {
    const {page,box} = locate(reason.field,d,[],reason.code);
    return div('notice',p(reason.message),btn('Check benefit answers','edit:'+page+':'+box));
  };
  if (result.status !== 'estimate') {
    const links = result.status === 'error' ? [p(result.message)] :
      (result.status === 'invalid' ? result.problems : result.reasons.filter((r,i,all) =>
        all.findIndex(other => other.message === r.message) === i)).map(({ page, box, message }) =>
        el('section', {}, p(message), btn('Check my entry', 'edit:' + page + ':' + box)));
    return [h1('BrightTax cannot estimate this'), ...links,
      p('BrightTax is not certified by the CRA and cannot file a return.')];
  }
  const { outcome, lines, benefits } = result;
  const labels: Record<string,string> = {
    stable:'whether your household will stay the same', hasChildren:'children living with you in July 2026',
    cgeb:'groceries benefit conditions', under19Exception:'the exception for someone under 19', newcomerInfo:'newcomer information',
  };
  const breakdown = new Map([['12800','Taxable support received'],['21400','Child care deduction'],['22000','Deductible support paid'],
    ['41500','Advanced Canada workers benefit'],['45300','Canada workers benefit'],['42000','Federal tax'],['42100','CPP contributions'],['42800','Saskatchewan tax'],
    ['43500','Total payable'],['43700','Income tax deducted'],['44800','CPP overpayment'],
    ['45000','EI overpayment'],['45200','Refundable medical expense supplement'],['45350','Canada training credit'],['48200','Total credits']]);
  const separate: HTMLElement[] = benefits || skipBenefits ? [h2('Separate benefit estimate'),
    p('July 2026 to June 2027 · These payments are separate from your refund. This estimate excludes provincial credits and one-time payments.')] : [];
  if (benefits?.status === 'estimate') {
    for (const key of ['ccb','cgeb'] as const) {
      if (key === 'ccb' && !children) continue;
      const item = benefits[key];
      const title = key === 'ccb' ? 'Canada Child Benefit' : 'Canada Groceries and Essentials Benefit';
      if (item.status === 'estimate') {
        separate.push(row(title+' · yearly amount', formatDollars(item.annual)),
          ...item.payments.map(payment => row(payment.date, formatDollars(payment.amount))));
        if ('timingNote' in item && item.timingNote) separate.push(p(String(item.timingNote)));
      } else separate.push(h2(title), ...(item.status === 'unsupported' ?
        item.reasons.map(benefitIssue) : [p('You skipped this payment.'),btn('Check benefit answers','edit:benefits:benefits.'+key)]));
    }
    separate.push(p(benefits.notice),p(benefits.filingNote),div('workings',...workings(benefits.result.lines)));
  } else if (benefits?.status === 'unsupported') {
    separate.push(p('No benefit amount is shown.'), ...benefits.reasons.map(benefitIssue));
  } else if (skipBenefits || benefits) separate.push(p(children
    ? 'No benefit amount is shown because you skipped these payments.'
    : 'No benefit amount is shown because you skipped the groceries benefit.'));
  if (skipBenefits && skippedQuestion) separate.push(p('You left a question unanswered about ' +
    (labels[skippedQuestion.split('.')[1]?.split('-')[0] ?? ''] ?? 'benefit eligibility') + '.'));
  return [div('kicker', person ? person + '’s 2025 estimate' : 'Your estimate'),
    h1(outcome.kind === 'zero' ? 'No refund or balance owing' : outcome.kind === 'refund' ? 'Estimated refund' : 'Estimated balance owing'),
    ...(outcome.kind === 'zero' ? [] : [el('output', { class: 'total' }, formatDollars(outcome.amount))]),
    ...(empty && outcome.kind === 'zero' ? [p('BrightTax found no tax, refund or balance from what you entered.')] : []),
    ...(lines.some(l=>l.ref.form==='T778' && l.ref.line==='10') &&
      lines.some(l=>l.ref.form==='T778' && l.ref.line==='67980' && l.value.kind==='money' && l.value.amount===0)
      ? [p('Your net income was higher and no exception applied. You have no child care deduction. The other person normally claims it on their own return.','notice'),
        btn('Check child care','edit:childCare:childCare.exceptions')] : []),
    ...(omittedTransfer(d) ? [p('Your partner claimed line 58210. You chose not to transfer unused amounts, so this estimate leaves out any unused Saskatchewan child amount.', 'notice'),
      btn('Check the transfer','edit:partnerTransfers:partnerTransfers.claim')] : []),
    ...(omittedPremiums ? [p('You left out some or all T4 box 85 premiums. They are excluded from the refundable medical expense supplement on line 45200.', 'notice')] : []),
    p(result.notice, 'notice'), h2('How it adds up'),
    ...lines.flatMap(({ ref, value }) => ref.form === 'T1' && breakdown.has(ref.line) && value.kind === 'money'
      ? [row(breakdown.get(ref.line) + ' · ' + ref.line, formatDollars(value.amount))] : []),
    ...separate, h2('Checklist'), el('ul', { class: 'result-list' }, ...result.checklist.map(item => el('li', {}, item.message)),
      coupled(d) && d.selected.includes('dependentChildren') && el('li',{},'If you had no partner or lived apart without support for part of 2025, check lines 30400 and 58160. '+earlierClaimLimit)),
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
    el('a', { href: officialURL('https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals/filing-dates-tax-return.html'),
      target: '_blank', rel: 'noopener noreferrer' }, 'CRA · Filing and payment dates for 2025 (opens canada.ca in a new tab)')];
}
