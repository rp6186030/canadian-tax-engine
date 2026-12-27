import { CPP_ELECTION_QUESTION } from '../../engine/input/sections/seniors';
import { SPOUSAL_PLAN_QUESTIONS } from '../../engine/input/sections/spousalPlan';
import { SPOUSE_DEATH_QUESTION } from '../../engine/input/sections/pensions';
import { AWARD_CONDITIONS } from '../../engine/input/sections/t4a';
import type { Draft } from './answers';
import { btn, details, div, el, field, h1, h2, p, fullQuestion, row, tick } from './elements';
import { awards, awardAmounts, boxNames, business, changeMonth, copied, death, deathOwner, election, isPensionList, latestCopy,
  marked, otherCodes, papers, paperSignature, pensionSteps, prefixes, program, rowPrompts, singleCopy, statuses, typeName, type Paper, type PensionStep } from './pensions';

function ask(d: Draft, path: string, label: string, choices?: string[]) {
  return fullQuestion(path,label,d.values[path],choices);
}

function choice(d: Draft, path: string, title: string) {
  return el('fieldset', {}, el('legend', {}, title), ...['No','Yes','Unsure'].map((text,i) => {
    const value = ['false','true','unsure'][i]!;
    return el('label', { class: 'choice' }, el('input', { type: 'radio', name: path, value, checked: d.values[path] === value }), text);
  }));
}

function awardPage(d: Draft) {
  if (!awards(d)) return [p('Enter each T4A with box 105 first. Report missing awards in Last checks.')];
  return [p('Have your T4A slips and enrolment records ready.'),
    p('If you choose No, BrightTax uses only the basic exemption.'),
    choice(d, 'scholarships.program', program),
    el('div', { id: 'award-detail', hidden: d.values['scholarships.program'] !== 'true' },
      p('Combine all your T4A box 105 amounts by program type. Enter 0.00 for none.'),
      ...Object.entries(awardAmounts).map(([k,label]) => field('scholarships.' + k,label,d.values['scholarships.' + k])),
      ask(d,'scholarships.meetsConditions',AWARD_CONDITIONS))];
}

function electionPage(d: Draft) {
  if (!election(d)) return [p('Check your T4 and T4A(P) entries. Report missing CPP election details in Last checks.')];
  const status = d.values['cppElection.status'];
  const month = 'cppElection.month';
  const allYear = 'cppElection.receivedRetirementPensionAllYear';
  const question = ask(d,allYear,CPP_ELECTION_QUESTION);
  question.append(el('label', { class: 'choice' }, el('input', { type: 'radio', name: allYear, value: 'unsure',
    checked: d.values[allYear] === 'unsure' }), 'Unsure'));
  return [p('Have your T4A(P) and any Form CPT30 ready.'), question,
    el('fieldset', {}, el('legend', {}, 'CPP election'), ...Object.entries(statuses).map(([key,text]) =>
      el('label', { class: 'choice' }, el('input', { type: 'radio', name: 'cppElection.status', value: key, checked: status === key }),
        text + ' (' + key + ')')),
      el('label', { class: 'choice' }, el('input', { type: 'radio', name: 'cppElection.status', value: 'unsure',
        checked: status === 'unsure' }), 'Unsure')),
    el('div', { id: 'cpp-month', hidden: !changeMonth(status) },
      ask(d,month,'Month you gave Form CPT30 to your employer',[...Array.from({length:12},(_,i) => String(i+1)), 'unsure']))];
}

function numbers(names: Record<string,string>) {
  return Object.keys(names).map(k => k.slice(3)).join(', ');
}

function follow(d: Draft, id: Paper, at: string) {
  const prompts = rowPrompts(d,id,at);
  return [
    ...Object.entries(prompts).map(([k,text]) => ask(d,at + k,text,k === 'box018Plan' ? ['yes','no','unsure'] : undefined)),
    ...(id === 't4rifSlips' && d.values[at + 'spousal'] === 'true' ? [p(SPOUSAL_PLAN_QUESTIONS.box24,'excess')] : []),
  ];
}

function slip(d: Draft, id: Paper, at: string, index: number) {
  const {common,more,stops,help} = papers[id];
  const boxes = (names: Record<string,string>) => div('grid', ...Object.entries(names).map(([key,text]) =>
    field(at + key, 'Box ' + key.slice(3) + ' · ' + text, d.values[at + key])));
  const reviewed = d.values[at + 'reviewed'] === paperSignature(id);
  const check = tick(at + 'reviewed', copied, reviewed);
  const control = check.querySelector('input')!;
  const hint = el('small', { id: at + 'hint', role: 'status' });
  control.setAttribute('aria-describedby', hint.id);
  const moreGroup = details('More · boxes ' + numbers(more), boxes(more));
  const stopGroup = details('Boxes BrightTax can’t use yet · ' + (id === 't4aSlips' ? '020, 048 and other codes' : stops.match(/\b\d+\b/g)!.join(', ')),
    p(stops), id === 't4aSlips' && boxes(business),
    id === 't4aSlips' && details('Look up other codes on the T4A', ...otherCodes.map(text => p(text))),
    id === 't4aP' && boxes(death));
  const groups = [moreGroup,stopGroup];
  const update = () => {
    control.disabled = groups.some(node => node.classList.contains('unread'));
    hint.textContent = control.disabled ? 'Open both numbered groups before confirming this slip.' : '';
  };
  for (const node of groups) {
    node.open = Array.from(node.querySelectorAll('input')).some(input => !!input.value);
    node.className = 'boxes' + (!reviewed && !node.open ? ' unread' : '');
    node.ontoggle = () => { if (node.open) { node.classList.remove('unread'); update(); } };
  }
  update();
  return el('section', { id: 'row-' + index }, isPensionList(id) && h2('Slip ' + (index + 1)),
    p(help), boxes(common), ...groups, el('div', { id: at + 'follow' }, ...follow(d,id,at)),
    div('notice',hint,check), btn('Remove slip ' + (index + 1),'remove:' + index));
}

type CanadianStep = Exclude<PensionStep,'foreignPensions'>;
export function pensionPage(d: Draft, id: CanadianStep) {
  const title = h1(pensionSteps[id]);
  if (id === 'cppElection') return [title, ...electionPage(d)];
  if (id === 'scholarships') return [title, ...awardPage(d)];
  const v = d.values;
  return [title, p('Have your 2025 ' + typeName(id) + ' slip handy.', 'lead'),
    p('Leave empty boxes blank. Enter a printed zero as 0.00.'),
    ...prefixes(d,id).map((at,i) => slip(d,id,at,i)),
    isPensionList(id) ? btn('+ Add slip','add','outline') : tick(id + '.single',singleCopy(id),v[id + '.single'] === singleCopy(id)),
    choice(d,id + '.marked',marked),
    el('div', { id: 'amended', hidden: v[id + '.marked'] !== 'true' },
      p('Remove any cancelled or replaced copy. Keep the latest valid slip.'),
      tick(id + '.latest',latestCopy(id),v[id + '.latest'] === latestCopy(id))),
    ...(deathOwner(d) === id ? [ask(d,'pensionFromSpouseDeath',SPOUSE_DEATH_QUESTION)] : [])];
}

export function pensionReview(d: Draft, id: CanadianStep) {
  const v = d.values;
  const pretty = (value?: string) => value === 'true' ? 'Yes' : value === 'false' ? 'No' : value || 'Blank';
  if (id === 'cppElection') return !election(d) ? [] : [
    row('CPP retirement pension all year',pretty(v['cppElection.receivedRetirementPensionAllYear'])),
    row('CPP election',statuses[v['cppElection.status'] as keyof typeof statuses] ?? 'Blank'),
    ...changeMonth(v['cppElection.status']) ? [row('CPT30 month',pretty(v['cppElection.month']))] : []];
  if (id === 'scholarships') return !awards(d) ? [] : [row(program,pretty(v['scholarships.program'])),
    ...v['scholarships.program'] === 'true' ? [
      ...Object.entries(awardAmounts).map(([k,label]) => row(label,pretty(v[id + '.' + k]))),
      row('Award conditions', pretty(v['scholarships.meetsConditions']))] : []];
  return [...prefixes(d,id).flatMap((at,i) => [
    h2(typeName(id) + ' ' + (i+1)),
    ...Object.entries(boxNames(id)).filter(([k]) => v[at + k]).map(([k,text]) => row(k.slice(3) + ' · ' + text, v[at + k]!)),
    ...Object.entries(rowPrompts(d,id,at)).map(([k,label]) => row(label.split('\n')[0]!,pretty(v[at + k]))),
  ]), row(marked,pretty(v[id + '.marked'])),
  ...v[id + '.marked'] === 'true' ? [row(latestCopy(id), v[id + '.latest'] === latestCopy(id) ? 'Yes' : 'Blank')] : [],
  ...deathOwner(d) === id ? [row(SPOUSE_DEATH_QUESTION,pretty(v.pensionFromSpouseDeath))] : []];
}

// Keep the field being typed in place when a later question changes.
export function updatePensionPage(d: Draft, id: CanadianStep, input: HTMLInputElement | HTMLSelectElement) {
  const v = d.values;
  const name = input.name;
  if (id === 'cppElection') {
    document.getElementById('cpp-month')!.hidden = !changeMonth(v['cppElection.status']);
    return;
  }
  if (id === 'scholarships') {
    document.getElementById('award-detail')!.hidden = v['scholarships.program'] !== 'true';
    return;
  }
  const at = name.slice(0,name.lastIndexOf('.') + 1);
  if (name.endsWith('.reviewed') && input instanceof HTMLInputElement) {
    if (input.disabled || Object.keys(boxNames(id)).some(k => !document.getElementsByName(at + k).length)) input.checked = false;
    v[name] = input.checked ? paperSignature(id) : '';
  } else if (name.endsWith('.latest') || name.endsWith('.single')) {
    v[name] = input instanceof HTMLInputElement && input.checked ? name.endsWith('.latest') ? latestCopy(id) : singleCopy(id) : '';
  } else if (name.startsWith(id + '.') && !name.endsWith('.marked')) {
    delete v[at + 'reviewed'];
    if (input instanceof HTMLInputElement && input.inputMode === 'decimal' || name.endsWith('.spousal')) {
      const group = document.getElementById(at + 'follow')!;
      if (!group.contains(input)) group.replaceChildren(...follow(d,id,at));
      else if (id === 't4rifSlips') {
        group.querySelector('.excess')?.remove();
        if (v[name] === 'true') group.append(p(SPOUSAL_PLAN_QUESTIONS.box24,'excess'));
      }
    }
  }
  document.getElementById('amended')!.hidden = v[id + '.marked'] !== 'true';
  for (const control of document.querySelectorAll<HTMLInputElement>('form input[type=checkbox], form input[type=radio]')) {
    if (control.type === 'checkbox') control.checked = !!v[control.name];
    else control.checked = v[control.name] === control.value;
  }
}
