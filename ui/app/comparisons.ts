import { formatDollars, parseDollars } from '../../engine/money';
import type { ResultLine } from '../../engine/result';
import type { Draft } from './answers';
import { dollars } from './dollars';
import { claimant, coupled, included } from './family';

// In the read without the T778 deduction, T1 23400 is before both
// 21400 and 23500. For a loss use the engine's already floored 23600.
// Return only the two comparison figures, never a projected refund.
export function careIncomes(d:Draft,lines:readonly ResultLine[]) {
  const value=(code:string)=>lines.find(l=>l.ref.form==='T1' && l.ref.line===code)?.value;
  const before=value('23400');
  const mine=before?.kind==='money' && before.amount<0 ? value('23600') : before;
  const other=dollars(d.values['childCare.otherPerson.netIncome'] ?? '');
  if (mine?.kind!=='money' || !other || other.startsWith('-')) return;
  return ['Your net income before lines 21400 and 23500 · '+formatDollars(mine.amount),
    'Other person’s net income before those lines · '+formatDollars(parseDollars(other))];
}

// The last page of checks depends on the return. Only the facts on that
// page can leave this read. Never expose the provisional settlement.
export function comparisonFacts(d:Draft, lines:readonly ResultLine[]) {
  const amount = (form:string,line:string) => {
    const value = lines.find(l=>l.ref.form===form && l.ref.line===line)?.value;
    return value?.kind==='money' ? value.amount : undefined;
  };
  const v=d.values;
  const order:string[]=[];
  if (coupled(d) && d.selected.includes('dependentChildren') && included(d)) {
    const mine=amount('T1','26000');
    const partner=dollars(v['partnerTransfers.taxableIncome'] ?? '');
    if (mine===undefined || !partner) return;
    order.push('Your line 26000 · '+formatDollars(mine),'Your partner’s line 26000 · '+formatDollars(parseDollars(partner)),
      (v[claimant]==='partner'?'Your partner claims':'You claim')+' for '+included(d)+' on line 58210.');
  }

  // Same positive-line test as engine/federal/other-person-split-income.
  // A change in amount alone does not change whom to check on T1206.
  const claims:string[]=[];
  function check(person:string,...codes:string[]) {
    const active=codes.filter(code=>(amount(code.startsWith('5')?'SK428':'T1',code) ?? 0)>0);
    if (active.length) claims.push(person+' · '+active.join(', '));
  }
  if (coupled(d)) {
    check('Your partner','30300','58120','30425','45200','32600','58640');
    if (d.selected.includes('canadaWorkersBenefit') && v['canadaWorkersBenefit.partner.isEligibleSpouse']==='true')
      check('Your partner on Schedule 6','45300');
  }
  if (d.selected.includes('dependentChildren')) for (let i=0;i<(d.counts.dependentChildren ?? 0);i++)
    if (v['dependentChildren.'+i+'.claim']==='eligibleDependant') check('Child '+(i+1),'30400','58160');
  // C3 must identify each person before enabling adult or disability transfers.
  check('Other dependant','30450','58200','58400','31800','58480');
  return {childAmountExceptions:order, otherPersonSplitIncome:claims.length ?
    ['Check these claims above zero.',...claims] : ['None of these claims is above zero.']};
}
