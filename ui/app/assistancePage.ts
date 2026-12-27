import { formatDollars } from '../../engine/money';
import { SOCIAL_ASSISTANCE_QUESTIONS as prompts } from '../../engine/input/social-assistance';
import { assistanceState, type Employee } from './employee';
import { assistance, comparisonIncome, detailsConfirmed, finalAmounts, ownPortion, ownSlips, partnerSlips, positiveAmount } from './assistance';
import { dollars } from './dollars';
import { locate } from './estimate';
import { btn, details, div, el, field, h1, h2, p, row, tick } from './elements';

const together = 'Paid while you lived together as partners';
const exempt = 'Amount the CRA lets you leave out';
const finalLabel = 'Your partner’s final net income · line 23600';

export function assistanceNote(s: Employee, state = assistanceState(s)) {
  return state.note ? [p(state.note,'notice')] : [];
}

export function assistanceAllocation(s: Employee, state = assistanceState(s)) {
  const figure = state.figure;
  if (figure?.status !== 'allocation') return state.problems.map(problem=>p(problem.message,'notice'));
  const v = s.draft.values;
  return [h2('Who reports the payments'),
    row('You report on line 14500',formatDollars(figure.own14500)),
    row('Your partner reports on line 14500',formatDollars(figure.partner14500)),
    p('Each of you now finishes your own return with the line 14500 amount above. Check child care, benefit repayments, disability supports and transfers again.'),
    field('partner.netIncome',finalLabel,v['partner.netIncome']),
    p('Copy line 23600 from your partner’s return after placing the payments. It uses the amounts on that return, including any child care deduction and social benefits repayment. The comparison figure leaves those out.'),
    el('div',{id:'assistance-note',role:'status'},...assistanceNote(s,state)),
    tick(finalAmounts,'I used the payments shown on both returns and checked my partner’s final line 23600.',v[finalAmounts]==='true')];
}

export function assistanceComparison(s: Employee, state = assistanceState(s)) {
  const {figure,problems} = state, d=s.draft;
  if (!figure || (figure.status!=='comparison' && figure.status!=='allocation')) {
    const problem = problems[0];
    if (!problem || !d.values[detailsConfirmed]) return [];
    const target = locate(problem.field,d);
    return [p(problem.message,'notice'),...target.page!==assistance && target.page!=='review' ?
      [btn('Check this answer','edit:'+target.page+':'+target.box)] : []];
  }
  return [
    ...(figure.comparison === null ? [p('There are no reportable payments to compare for the time you lived together.')] : [
      h2('Compare your incomes'),
      row('Your figure for the comparison',formatDollars(figure.comparison)),
      p('Give this figure to your partner for their comparison. It leaves out all social assistance, child care expenses and social benefits repayment.'),
      field(comparisonIncome,'Your partner’s figure for the comparison',d.values[comparisonIncome]),
      p('Use your partner’s whole-year line 23600 worked out again without social assistance (14500), child care expenses (21400) and social benefits repayment (23500). Use your agreed pension split, if any. A student’s disability supports claim may change which figure to use. Ask the CRA if unsure.'),
    ]),
    el('div',{id:'assistance-allocation'},...assistanceAllocation(s,state))];
}

export function assistancePage(s: Employee) {
  const d = s.draft, v = d.values;
  const own = ownSlips(d), other = Array.from({length:d.counts[partnerSlips] ?? 0},(_,i)=>partnerSlips+'.'+i+'.');
  const hasExemption = own.some(i=>positiveAmount(v[ownPortion(i,'exempt')])) || other.some(at=>positiveAmount(v[at+'exempt']));
  return [h1('Social assistance for couples'),
    p('Use the payment records for both of you. Enter the reportable part paid while you lived together as spouses or common-law partners. Leave out workers’ compensation in box 10.'),
    p('After leaving out any exempt amount, enter the part paid while you lived together. Enter 0.00 if none. Use the dates the payer actually paid, including amounts paid directly to a landlord. Do not divide by months.'),
    p('Leave the exemption box blank if none. Include care for either partner or a relative of either of you.'),
    details('Which care payments can be left out?',
      p(prompts.exempt),p(prompts.detailsConfirmed.split('\n').at(-1)!.slice(2))),
    h2('Your T5007 slips'),
    ...(own.length ? own.map(i=>div('',
      row('T5007 slip '+(i+1)+' · box 11 already entered',dollars(v['t5007Slips.'+i+'.box11'] ?? '')!),
      field(ownPortion(i,'exempt'),exempt,v[ownPortion(i,'exempt')]),
      field(ownPortion(i,'together'),together,v[ownPortion(i,'together')]))) :
      [p('You have no T5007 box 11 amounts entered.')]),
    h2('Your partner’s T5007 slips'),
    p('Add each of your partner’s slips with an amount in box 11. If they have none, leave this list empty.'),
    ...other.map((at,i)=>el('section',{},h2('Partner’s slip '+(i+1)),
      field(at+'box11','Box 11 · Social assistance payments',v[at+'box11']),
      field(at+'exempt',exempt,v[at+'exempt']),field(at+'together',together,v[at+'together']),
      btn('Remove partner’s slip '+(i+1),'remove-assistance-slip:'+i))),
    btn('Add a partner’s T5007','add-assistance-slip','outline'),
    div('notice',hasExemption && p(prompts.detailsConfirmed.split('\n').at(-1)!.slice(2)),
      tick(detailsConfirmed,'I checked who was named, the payment dates and any exemptions. I included each valid slip once.',v[detailsConfirmed]==='true')),
    el('div',{id:'assistance-comparison'},...assistanceComparison(s))];
}
