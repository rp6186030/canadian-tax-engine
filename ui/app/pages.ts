import { MARITAL_STATUSES } from '../../engine/input/types';
import { PARTNER_QUESTIONS } from '../../engine/input/sections/partner';
import { QUESTIONS, RESIDENCY_REASON } from '../../engine/input/scope';
import { DENTAL_CODES, EMPLOYMENT_PROVINCES, OTHER_BOX_QUESTION, T4_AMOUNTS_HELP, T4_OPTIONS_HELP } from '../../engine/input/sections/t4';
import { checks, common, entered, exemptions, more, pending, provinces, slipSignature, steps, type Employee } from './employee';
import { help } from './topic-help';
import { categories, listSignature, residence, statement, titles } from './scope';
import { askPremiums } from './forms';
import { boxes, yearPages } from './labels';
import { btn, details, div, el, field, h1, h2, p, question, row, tick } from './elements';

export const nameOf = (s: Employee) => [s.draft.displayNames.first, s.draft.displayNames.last].join(' ').trim();
export function welcome(saved: boolean, incompatible: boolean) {
  const desk = document.querySelector<HTMLTemplateElement>('#desk')!.content.cloneNode(true);
  return [
    div('hero', div('', div('kicker', 'Personal tax estimate'), h1('Will you get money back or owe?'),
      p('Enter your T4 slips, follow the math line by line and check what you might have missed.', 'lead'),
      div('actions', incompatible ? btn('Clear my answers', 'clear', 'primary') :
        btn(saved ? 'Resume my answers →' : 'Get started →', 'start', 'primary'))), desk),
    div('intro', el('section', {}, h2('What works today?'),
      p('This version estimates 2025 tax for someone with one or more T4 slips who lived in Saskatchewan all year and on December 31, 2024.'),
      details('What’s outside this estimate?', p('Other slips, claims, partner and dependant entries are not in the app yet. BrightTax will stop if you need one.'))),
    el('section', {}, h2('What to have ready'), el('ul', {}, el('li', {}, 'Every 2025 T4, including extra pages with codes'),
      el('li', {}, 'Your birth month and year'), el('li', {}, 'No SIN or account numbers needed')))),
    p('This is an estimate. BrightTax is not certified by the CRA and cannot file a return.', 'notice'),
  ];
}

export function aboutYou(s: Employee, save: boolean) {
  const v = s.draft.values;
  const personal = (key: string, label: string) => div('', field(key, label + ' (optional)', s.draft.displayNames[key], 'text'),
    el('small', {}, 'Used only to label your estimate. It stays on this device.'));
  const nodes = [h1('About you'), p('Start with your situation in 2025.', 'lead'),
    div('grid', personal('first', 'First name'), personal('last', 'Last name')),
    p('You don’t need your SIN here. You’ll use it when you file.'),
    div('notice', tick('save', 'Save my answers on this device', save),
      el('small', {}, 'Untick this on a shared computer. This browser keeps your names and answers when you leave. Unticking removes the saved copy.')),
    question('province', 'Where did you live on December 31, 2025?', s.province, provinces),
    el('small', {}, 'Only Saskatchewan is available today.')];
  if (!s.province) return nodes;
  if (s.province !== 'Saskatchewan') return [...nodes, el('p', { role: 'alert' }, RESIDENCY_REASON.message)];
  const last = 'questions.' + residence;
  return [...nodes, div('grid', field('birthYear', 'Birth year', v.birthYear, 'numeric'),
    question('birthMonth', 'Birth month', v.birthMonth, Array.from({ length: 12 }, (_, i) => String(i + 1)))),
    question('residentOfSaskatchewanAllYear', 'Did you live there all year?', v.residentOfSaskatchewanAllYear),
    question(last, QUESTIONS[residence].ask, v[last]),
    question('maritalStatus', PARTNER_QUESTIONS.maritalStatus, v.maritalStatus, MARITAL_STATUSES),
    el('small', {}, 'We show one person’s estimate at a time. Partner entries are not in the app yet.'),
    question('statusChangedIn2025', PARTNER_QUESTIONS.statusChangedIn2025, v.statusChangedIn2025),
    question('children', 'Do you have dependent children?', s.children),
    question('hasDependants', PARTNER_QUESTIONS.hasDependants, v.hasDependants)];
}

const counter = (title: string, index: number, count: number) =>
  el('div', { class: 'kicker', id: 'part-count' }, title + ' · Step ' + (index + 1) + ' of ' + count);
export function year(s: Employee, i: number) {
  const [title, questions, groups] = yearPages[i]!;
  const choice = (id: string, label: string) => tick('year-' + id, label, s.chosen.includes(id));
  const usual = ['rrsp', 'fhsa', ...yearPages.flatMap(([, entries]) => Object.keys(entries))];
  const name = s.draft.displayNames.first || s.draft.displayNames.last;
  const extra = Object.keys(categories['Other income, claims and special taxes'])
    .filter(id => ['extraTax', 'extraClaims'].includes(id) === !!i);
  return [counter('Your year', i, 2), h1(title),
    i ? el('fieldset', {}, el('legend', {}, 'Put money into an RRSP or first home savings account (FHSA)?'),
      choice('rrsp', 'RRSP'), choice('fhsa', 'FHSA')) :
      p((name ? 'Hi, ' + name + '! ' : '') + 'In 2025, did you do any of these? Tick all that apply. You can adjust the list next.', 'lead'),
    ...Object.entries(questions).map(([id, label]) => choice(id, label)),
    details(i ? 'More claims and past years' : 'More income and benefits',
      ...groups.flatMap(group => {
        const ids = Object.keys(categories[group as keyof typeof categories]).filter(id => !usual.includes(id));
        return ids.length ? [details(group, ...ids.map(id => choice(id, titles[id]!)))] : [];
      }), ...extra.map(id => choice(id, titles[id]!)))];
}

export function picker(s: Employee, opened: boolean) {
  const selected = s.chosen.map(id => div('item', tick('suggest-' + id,
    id === 't4Slips' ? 'Employment income · T4' : titles[id]!, true),
    id !== 't4Slips' && el('small', { role: 'alert' }, 'Not in the app yet. BrightTax cannot give an estimate with this topic.')));
  const topic = (id: string) => {
    const label = tick('topic-' + id, titles[id]!, s.chosen.includes(id));
    if (help[id]) label.querySelector('span')!.append(el('small', { class: 'topic-help' }, help[id]!));
    return label;
  };
  const list = details('More · Add something else',
    el('label', { class: 'field' }, el('b', {}, 'Find a slip or claim'), el('input', { type: 'search', placeholder: 'Try T4, tuition or rent' })),
    p('Read the whole list. Include anything you are unsure about, even if you received no slip.'),
    el('div', { id: 'list' }, ...Object.entries(categories).map(([group, items]) =>
      el('section', {}, h2(group), ...Object.keys(items).map(id => div('item',
        topic(id),
        id !== 't4Slips' && el('small', {}, 'Not in the app yet')))))));
  list.open = opened;
  const confirm = tick('listReviewed', statement, s.list === listSignature(s.chosen));
  confirm.querySelector('input')!.disabled = !opened;
  return [h1('Your slips'), p('Keep only the slips and situations you have. Untick anything that does not apply.', 'lead'),
    ...selected, list, div('notice', confirm, el('small', { id: 'confirmHelp' }, opened ?
      'Check this only after reading every topic.' : 'Open More and read the whole list first.'))];
}

export function boxLabel(key: string) {
  if (key === 'claim85') return askPremiums;
  const code = key.slice(3);
  const heading = Number(code) >= 30 && !['44','45','46','52','55','56'].includes(code) ? 'Code ' : 'Box ';
  return heading + code + ' · ' + boxes[key];
}

export function slips(s: Employee) {
  return [h1(steps.t4Slips), details('Questions and instructions',
    ...[T4_AMOUNTS_HELP, T4_OPTIONS_HELP].flatMap(text => text.split('\n').map(line => p(line)))),
    ...s.slips.map((signature, i) => {
      const prefix = 't4Slips.' + i + '.';
      const value = (key: string) => s.draft.values[prefix + key];
      const box = (key: string) => key === 'box10' || key === 'box45'
        ? question(prefix + key, boxLabel(key), value(key), key === 'box10' ? EMPLOYMENT_PROVINCES : DENTAL_CODES)
        : field(prefix + key, boxLabel(key), value(key), key === 'box29' ? 'numeric' : 'decimal');
      const extra = details('More · boxes and codes', div('grid', ...more.map(box)));
      extra.open = more.some(key => !!value(key));
      return el('section', {}, h2('Slip ' + (i + 1)), div('grid', ...common.map(box)),
        el('fieldset', {}, el('legend', {}, boxLabel('box28')), ...exemptions.map((key, j) =>
          tick(prefix + key, ['CPP/QPP', 'EI', 'PPIP'][j]!, value(key) === 'true'))),
        extra, el('div', { id: prefix + 'medical', hidden: !value('box85') },
          question(prefix + 'claim85', askPremiums, value('claim85'))),
        question(prefix + 'hasOtherBoxesOrCodes', OTHER_BOX_QUESTION, value('hasOtherBoxesOrCodes')),
        p('If a code has no matching box here, answer Yes. Leave out personal and account numbers.'),
        div('notice', tick('slip-' + i, entered, signature === slipSignature)),
        i > 0 && i === s.slips.length - 1 && btn('Remove slip ' + (i + 1), 'remove'));
    }), btn('+ Add slip', 'add', 'outline')];
}

export function last(s: Employee, part: number) {
  const pages = checks(s);
  return [counter('Last checks', part, pages.length),
    ...pages[part]!.map(({ title, ids }, i) =>
      el('section', { class: 'scope-group' }, i ? h2(title) : h1(title),
        !i && p('Answer each question or choose “None of these apply to me” for a whole group.', 'lead'),
        ...ids.flatMap(id => [
          id === 'foreignPropertyReporting' && p('For Form T1135, count the total cost at any one time, even for property you still own. Include foreign bank accounts and non-registered foreign shares held through a Canadian broker.'),
          id === 'cpt30ElectionOrRevocation' && p('Include an earlier election still in effect or a midyear stop or restart, even if box 28 is blank.'),
          question('questions.' + id, QUESTIONS[id].ask, s.draft.values['questions.' + id]),
        ]),
        ids.length > 1 && btn('None of these apply to me', 'none:' + i, 'outline')))];
}

export function reviewPage(s: Employee) {
  const todo = pending(s);
  const person = nameOf(s);
  const v = s.draft.values;
  const topics = s.chosen.map(id => titles[id]).join(' · ') || 'None selected';
  const pretty = (value?: string) => value === 'true' ? 'Yes' : value === 'false' ? 'No' : value || 'Blank';
  return [h1(person ? 'Review for ' + person : 'Review'), p('Check your answers before asking for an estimate.', 'lead'),
    ...(todo.length ? [div('notice', h2('Still to finish'), ...todo.map(({ step, box }) =>
      btn(steps[step] + ' · In progress', 'edit:' + step + ':' + box)))] : []),
    ...(['about','year','pick','t4Slips','scope'] as const).map(step =>
      el('section', {}, div('row', h2(steps[step]), btn('Edit', 'edit:' + step, 'link')),
        step === 'pick' ? p(s.list === listSignature(s.chosen) ? 'You confirmed that none of the other topics apply' : 'Confirm the whole list.') :
        step === 'year' ? p(topics) : details('View entries',
          ...step === 'scope' ? checks(s).flat().flatMap(g => g.ids.map(id => row(QUESTIONS[id].ask.split('\n')[0]!, pretty(v['questions.' + id])))) :
            step === 'about' ? [row('Province', s.province), row('Birth year', pretty(v.birthYear)), row('Birth month', pretty(v.birthMonth)),
              row('Marital status', pretty(v.maritalStatus)), row('Dependent children', pretty(s.children)),
              ...['residentOfSaskatchewanAllYear', 'questions.' + residence, 'statusChangedIn2025', 'hasDependants'].map((key,i) =>
                row(['Saskatchewan all year', 'Outside Saskatchewan at the end of 2024', 'Status changed', 'Other dependant claims'][i]!, pretty(v[key])))] :
            Object.entries(v).filter(([key,value]) => key.startsWith('t4Slips.') && value).map(([path,value]) => {
              const [,index,key,sub] = path.split('.');
              return row('Slip ' + (Number(index) + 1) + ' · ' + (key === 'hasOtherBoxesOrCodes' ? 'Other boxes or codes' : boxLabel(key!)) +
                (sub ? ' · ' + sub : ''), pretty(value));
            }))))];
}
