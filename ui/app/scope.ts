import { exceptions, present, rolloverBoxes } from './pensions';
import { advancesOnly, inlineTopic } from './working-family';
import { childChoice, coupled, claimant } from './family';
import { seniorBirthYear, turningSeventy } from '../../engine/input/sections/seniors';
import { ADULT_AGE } from '../../engine/input/sections/t4';
import { QUESTIONS, type QuestionId } from '../../engine/input/scope';
import { groups } from '../design/catalog.mjs';
import { sections, topics } from '../design/scope.mjs';
import { ids, type Draft } from './answers';
import { help, names, split } from './topic-help';
import review from './scope-review.json';

export const residence = 'livedOutsideSaskatchewanAtEndOf2024';
const {disabilityAmount,...health} = groups.Health;
export const categories = { ...groups, Health:{disabilityAmount,...health}, 'Other income, claims and special taxes': { ...topics, ...split } };
export const titles: Record<string, string> = Object.assign({}, ...Object.values(categories));
for (const [id, title] of Object.entries(names)) if (Object.hasOwn(titles, id)) titles[id] = title;
export const topicText = (id: string) => titles[id] + (help[id] ? ' — ' + help[id] : '');
export const statement = 'I read the whole list. Nothing else on it applied to me in 2025.';
function signature(chosen: string[], text: (id:string)=>string) {
  return JSON.stringify([statement, chosen, Object.entries(categories).map(([category, items]) =>
    [category, Object.keys(items).map(id => [id, text(id)])])]);
}
export const listSignature = (chosen: string[]) => signature(chosen,topicText);

// Main 3f435709 already covered all six topics, including payments without
// slips. Only accept its exact list, and only if none of these was chosen.
const beforeEveryday: Record<string,string> = {
  otherInterest:'Interest without a slip',
  dividendsWithoutSlip:'Dividends, with or without a slip — Include foreign companies, T4PS, capital gains dividends, private or family businesses and dividends of uncertain type. Count dividends on investments funded by a relative or by you for them, even through a trust.',
  jointInvestmentConditions:'Joint investments — Include any shared account, private company shares or property held for another person, and co-owners including trusts and estates.',
  extraBenefits:'Other government payments or repayments — Include EI, parental insurance, workers’ compensation, social assistance, supplements and the universal child care benefit (RC62), even without slips.',
  t5007Slips:'T5007 · Workers’ compensation and social assistance',
  taxInstalments:'Tax instalments for 2025',
};
export function unchangedList(chosen:string[], list:string) {
  return !chosen.some(id=>Object.hasOwn(beforeEveryday,id)) &&
    list===signature(chosen,id=>beforeEveryday[id] ?? topicText(id));
}

// The review is evidence only. The browser always asks the live engine question.
// An added or reworded question must be reviewed before this list can stand in for it.
export function reviewed() {
  const routed = sections.flatMap(s => s.ids).concat(residence);
  return routed.length === ids.length && ids.every(id => {
    const row = review[id];
    return routed.filter(key => key === id).length === 1 && row?.ask === QUESTIONS[id].ask &&
      (!('id' in row) || (Object.hasOwn(titles, row.id) && row.topic === topicText(row.id)));
  });
}

// T1135 is always a separate decision, even without foreign income.
const foreign = 'foreignPropertyReporting';

// The previous release used the design triggers plus T1135. Never carry
// its conditional answers across, even if the triggering box is now blank.
export function resetLegacyChecks(draft: Draft) {
  const keep = new Set([residence, foreign, ...sections.filter(group => group.when === 'always').flatMap(group => group.ids)]);
  for (const id of ids) if (!keep.has(id)) delete draft.values['questions.' + id];
  delete draft.finished.scope;
}
// Extend the preview's triggers without duplicating the question groups.
const also: Record<string, string> = {
  minimumTaxExceptions: 'payrollGift', medicalExpensesForOthers: 'medicalExpenses',
  employerPrpp: 'always', partnerPlanContributions: 'rrsp', hbpOrLlpActivity: 'rrsp',
  sharedDividends: 't3Slips t5Slips otherInterest', spousalPlanIncome: 'markedPlan',
  partnerSocialAssistance: 'partner', partnerInvestments: 'partner', partnerReceipts: 'partner',
  partnerMedicalAdjustments: 'partner', otherPersonSplitIncome: 'partner+disabilitySupports partner+medicalExpenses partnerTransfers partner+canadaWorkersBenefit',
  childAmountExceptions: 'dependentChildren', partnerTransferChildren:'partnerTransfers',
};
const routing = [...sections.flatMap(group => {
  const ids = group.ids.filter(id => id !== foreign);
  const when = group.when!.replace(/\bt3Slips\b/g, ids.includes('capitalGains') ? 't3Gain' : 't3Slips');
  const shared: string[] = ids.filter(id => id === 'sharedDividends' || id === 'medicalExpensesForOthers');
  return [ids.filter(id => !shared.includes(id)), shared].filter(keys => keys.length).map(keys =>
    ({ ...group, ids: keys, when: [when, ...keys.map(k => also[k])].filter(Boolean).join(' ') }));
}),
  { title: 'Foreign property · T1135', when: 'always', ids: [foreign] }];

export function confirmList(chosen: string[], checked: boolean, opened: boolean, search: string) {
  return checked && opened && !search.trim() ? listSignature(chosen) : '';
}

export type CheckGroup = { title: string; ids: QuestionId[] };
export const hasWork = (chosen: readonly string[]) => ['t4Slips','selfEmployment','farming','otherEmploymentIncome'].some(id => chosen.includes(id));
function triggers(draft: Draft, chosen: readonly string[]) {
  const active = new Set([...chosen, 'always']);
  const v = draft.values;
  const has = (...keys: string[]) => keys.some(key => active.has(key));
  const marked = (...boxes: string[]) => Object.entries(v).some(([path, value]) =>
    path.startsWith('t4Slips.') && boxes.includes(path.split('.').pop()!) && value !== '');
  if (hasWork(chosen)) active.add('work');
  else active.delete('cppElection');
  if (has('t5Slips', 't3Slips', 't5013Slips', 'dividendsWithoutSlip', 'otherInterest',
    'foreignIncome', 'investmentExpenses', 'capitalGains', 'extraSavings')) active.add('investments');
  if (v.maritalStatus === 'commonLaw' || v.maritalStatus === 'married') active.add('partner');
  if (has('partner')) {
    if (v['partner.caregiver'] === 'true') active.add('partnerCare');
    if (v['partner.claimPartnerAmount'] === 'true') active.add('partnerClaim');
  }
  if (has('dependentChildren') && has('canadaWorkersBenefit')) active.add('workersChild');
  if (has('dependentChildren')) for (let i=0; i<(draft.counts.dependentChildren ?? 0); i++) {
    const choice = childChoice(draft,i);
    if (v['dependentChildren.'+i+'.disabilityClaim']==='true') { active.add('childDisability'); active.add('childAmount'); }
    if (coupled(draft) && v[claimant] === 'partner') active.add('childAmount');
    if (choice === 'eligibleDependant') active.add('eligibleChild');
    if (choice === 'childAmount') active.add('childAmount');
  }
  if (Number(v.birthYear) > 2025 - ADULT_AGE) {
    active.add('minor');
    active.add('t5Dividends'); // Ask the minor directly, even if no T5 was chosen.
  }
  const slip = (id: string, ...boxes: string[]) => has(id) && Object.entries(v).some(([path, value]) =>
    path.startsWith(id + '.') && boxes.includes(path.split('.')[2]!) && value !== '');
  const pensionBox = (id: string, key: string) => has(id) && Object.entries(v).some(([path,value]) =>
    path.startsWith(id + '.') && path.endsWith('.' + key) && present(value));
  if (pensionBox('t4aSlips','box105')) active.add('awardBox');
  if (pensionBox('t4aSlips','box131') || rolloverBoxes(draft,chosen).length) active.add('rdspBox');
  if (pensionBox('t4aSlips','box028')) active.add('selfEmployment');
  if (pensionBox('t4rspSlips','box16')) active.add('t4aSlips');
  if (['t4rifSlips','t4rspSlips'].some(id => has(id) && Object.entries(v).some(([path,value]) =>
    path.startsWith(id + '.') && path.endsWith('.spousal') && value === 'true'))) active.add('markedPlan');
  if (slip('t5Slips', 'box18')) active.add('t5Gain');
  if (slip('t3Slips', 'box21', 'foreignCapitalGains')) active.add('t3Gain');
  if (slip('t5Slips', 'box15', 'box16') || slip('t3Slips', 'box25', 'box34', 'foreignCapitalGains'))
    active.add('foreignBoxes');
  if (has('dividendsWithoutSlip') || slip('t5Slips', 'box10','box11','box12','box24','box25','box26') ||
      slip('t3Slips', 'box23','box32','box39','box49','box50','box51')) active.add('dividendIncome');
  if (has('t4Slips')) {
    if (marked('box38', 'box39', 'box41', 'box86', 'box90', 'box91', 'box92')) active.add('optionBoxes');
    if (marked('box46')) active.add('payrollGift');
    if (marked('box20', 'box52', 'box66', 'box67')) active.add('t4aSlips');
    if (marked('box66', 'box67')) active.add('rrsp');
    if (marked('box44', 'box77')) active.add('employeeGstRebate');
    if (marked('box42', 'box77')) active.add('employmentExpenses');
    if (marked('box44', 'box77', 'box87', 'box43')) active.add('extraPay');
    if (Object.entries(v).some(([key, val]) =>
      key.endsWith('.box28.cppQpp') && val === 'true')) active.add('cppElection');
  }
  const birth = Number(v.birthYear);
  if (has('work') && ((birth >= turningSeventy && birth <= seniorBirthYear) || has('t4aP'))) active.add('cppElection');
  if (has('employmentExpenses', 'otherDues', 't5013Slips', 'extraPay') ||
      v['questions.employmentExpenses'] === 'true' || v['questions.otherLine10400Income'] === 'true')
    active.add('employeeGstRebate');
  return active;
}

const triggered = (when: string, active: Set<string>) =>
  when.split(' ').some(term => term.split('+').every(key => active.has(key)));

// Unlike lastChecks, this ignores any stored answer. A disappearing
// trigger must not keep its own question visible through that answer.
function noClaimCheck(d: Draft, chosen: readonly string[], id: string) {
  // Both live questions explicitly say to answer No without a claim.
  // The death question still applies to someone completing Schedule 6.
  return (id==='cwbBox10Choice' || id==='cwbPartnerExemptIncome') &&
    chosen.includes('canadaWorkersBenefit') && advancesOnly(d);
}

export function applicableChecks(d:Draft,chosen:readonly string[]) {
  const active = triggers(d,chosen);
  return new Set(routing.filter(group=>triggered(group.when!,active)).flatMap(group=>group.ids).filter(id=>!noClaimCheck(d,chosen,id)));
}

const onPaper = (id: string, chosen: readonly string[]) =>
  Object.entries(exceptions).some(([paper,question]) => id === question && chosen.includes(paper));

export const calculatedChecks = ['childAmountExceptions','otherPersonSplitIncome'] as const;
export function lastChecks(draft: Draft, chosen: readonly string[]): CheckGroup[][] {
  const active = triggers(draft,chosen);
  const v = draft.values;
  const pages: CheckGroup[][] = [];
  const comparisons: CheckGroup[] = [];
  for (const group of routing) {
    if (group.ids.every(id => onPaper(id,chosen))) continue;
    // A previous direct answer still belongs on the page, even if an edit
    // removed its trigger. A list confirmation can never replace it.
    if (group.ids.includes('minorT5Dividends') && !active.has('minor')) continue;
    if (!group.ids.some(id => v['questions.' + id] !== undefined) &&
        !triggered(group.when!,active)) continue;
    if (group.ids.every(id=>chosen.includes(inlineTopic('questions.'+id) ?? ''))) continue;
    const ids = group.ids.filter(id=>!calculatedChecks.some(key=>id===key) && !noClaimCheck(draft,chosen,id));
    for (const key of calculatedChecks) if (group.ids.includes(key))
      comparisons.push({title:group.title!,ids:[key]});
    if (!ids.length) continue;
    const entry = { title: group.title!, ids: ids as QuestionId[] };
    const last = pages.at(-1);
    if (last && last.flatMap(g => g.ids).length + entry.ids.length <= 3) last.push(entry);
    else pages.push([entry]);
  }
  if (comparisons.length) pages.push(comparisons);
  return pages;
}

export function scopeValues(draft: Draft, chosen: string[], confirmed: string) {
  if (!reviewed() || confirmed !== listSignature(chosen)) return;
  const visible = new Set(lastChecks(draft, chosen).flat(2).flatMap(group => group.ids).concat(residence));
  const values = { ...draft.values };
  for (const id of ids) {
    if (visible.has(id) || onPaper(id,chosen) || chosen.includes(inlineTopic('questions.'+id) ?? '')) continue;
    if (noClaimCheck(draft,chosen,id)) {
      values['questions.'+id]='false';
      continue;
    }
    const row = review[id];
    if (['cwbBox10Choice','cwbPartnerDied','cwbPartnerExemptIncome'].includes(id) && chosen.includes('canadaWorkersBenefit') && !chosen.includes('partner')) {
      if (!['single','separated','divorced','widowed'].includes(values.maritalStatus ?? '') || values.statusChangedIn2025 !== 'false') return;
    } else if (id === 'minorT5Dividends' && chosen.includes('t5Slips')) {
      const year = Number(values.birthYear);
      if (!Number.isInteger(year) || year < 1000 || year > 2025 - ADULT_AGE) return;
    } else if ((id === 'cppPensionStarted' || id === 'cppDisabilityPension') && !triggers(draft,chosen).has('work')) {
      // Both live questions explicitly require employment or self-employment income.
      // The complete reviewed list excludes both, even with a T4A(P).
    } else if (id === 'partnerInfirmity' && chosen.includes('partner')) {
      if (values['partner.caregiver'] !== 'false') return;
    } else if (['childInfirmity','childSupportPayable','sharedCustodyDisagreement'].includes(id) &&
        chosen.includes('dependentChildren')) {
      // These questions explicitly exclude people making no such claim.
      if (!draft.counts.dependentChildren) return;
      for (let i = 0; i < draft.counts.dependentChildren; i++) {
        const path = 'dependentChildren.' + i;
        if (id!=='childSupportPayable' && values[path + '.disabilityClaim'] !== 'false' || !['childAmount','none'].includes(childChoice(draft,i) ?? '') ||
            id === 'sharedCustodyDisagreement' && childChoice(draft,i) !== 'none') return;
      }
    } else if (!('id' in row) || chosen.includes(row.id)) return;
    values['questions.' + id] = 'false';
  }
  return values;
}
