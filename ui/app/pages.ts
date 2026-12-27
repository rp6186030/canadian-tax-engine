import { subject } from './answers';
import { rdspSlips, approvalHelp, careOptions, once, medicalHelp, needsMedical } from './disability';
import { DISABILITY_SUPPORTS_HELP, DISABILITY_SUPPORTS_URL } from '../../engine/input/sections/disabilitySupports';
import { careTransfers, ownCare } from './employee';
import { approval, noReturn, otherHelp } from './dependants';
import { DIVIDENDS_WITHOUT_SLIP_QUESTION } from '../../engine/input/sections/dividends';
import { INSTALMENTS_QUESTION } from '../../engine/input/sections/taxInstalments';
import { INVESTMENT_EXPENSES_QUESTION } from '../../engine/input/sections/investmentExpenses';
import { dollars } from './entries';
import { foreignReview } from './foreignPage';
import { isPension, noWork, rolloverBoxes } from './pensions';
import { pensionReview } from './pensionPages';
import { CHILD_CARE_QUESTIONS } from '../../engine/input/sections/childCare';
import { childClaims, claimant, claimantOptions, coupled, omittedTransfer } from './family';
import { BENEFIT_QUESTIONS } from '../../engine/input/sections/benefit-questions';
import { CHILD_QUESTIONS } from '../../engine/input/sections/dependentChildren';
import { MEDICAL_ELIGIBLE_EXPENSES_URL } from '../../engine/input/sections/medicalExpenses';
import { DONATIONS_CARRYFORWARD_WARNING } from '../../engine/input/sections/donations';
import { TUITION_QUESTION } from '../../engine/input/sections/tuition';
import { payrollGifts, premiums, claimFields, claimSignature, isClaim, type Claim, type ClaimField } from './claims';
import { officialURL } from './labels';
import { MARITAL_STATUSES } from '../../engine/input/types';
import { PARTNER_QUESTIONS } from '../../engine/input/sections/partner';
import { QUESTIONS, RESIDENCY_REASON } from '../../engine/input/scope';
import { T4_AMOUNTS_HELP, T4_OPTIONS_HELP } from '../../engine/input/sections/t4';
import { JOINT_ENTRY_HELP, JOINT_INVESTMENT_QUESTION } from '../../engine/input/sections/jointInvestments';
import { withBlanks, comparisons, checks, followUps, pending, provinces, reviewSteps, steps, type Employee } from './employee';
import { fieldAt } from './fields';
import { supported } from './forms';
import { help } from './topic-help';
import { calculatedChecks, categories, hasWork, listSignature, residence, statement, titles } from './scope';
import { askPremiums, portionPrompt } from './labels';
import { amended, latest, reportBox, confirmation, exemptions, label, rrsp, signature, spec, type SlipId } from './slips';
import { boxLabel, yearPages } from './labels';
import { btn, details, div, el, field, h1, h2, p, months, question, fullQuestion, row, tick } from './elements';

export const nameOf = (s: Employee) => [s.draft.displayNames.first, s.draft.displayNames.last].join(' ').trim();
export function welcome(saved: boolean, incompatible: boolean) {
  const desk = document.querySelector<HTMLTemplateElement>('#desk')!.content.cloneNode(true);
  return [
    div('hero', div('', div('kicker', 'Personal tax estimate'), h1('Will you get money back or owe?'),
      p('Enter your slips and claims, follow the math line by line and check what you might have missed.', 'lead'),
      div('actions', incompatible ? btn('Clear my answers', 'clear', 'primary') :
        btn(saved ? 'Resume my answers →' : 'Get started →', 'start', 'primary'))), desk),
    div('intro', el('section', {}, h2('What works today?'),
      p('This version estimates 2025 tax for one person who lived in Saskatchewan all year and on December 31, 2024. You can enter T4, T5, T3, T4E, T5007, Canadian interest and dividends without slips, investment expenses, tax instalments, Canadian and foreign pensions, T4A awards, RRSP contributions, donations, medical expenses, disability amounts and supports, RDSP repayments, tuition and student loan interest. Include a partner, dependent children, child care, other dependants, support payments and the Canada workers benefit. Check child and groceries benefits separately.'),
      details('What’s outside this estimate?', p('Shared claims, some slips and some special care arrangements are outside this estimate. BrightTax will stop if you need one.'))),
    el('section', {}, h2('What to have ready'), el('ul', {}, el('li', {}, 'Your 2025 slips, receipts, tuition certificates and latest notice of assessment'),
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
    el('small', {}, 'We show one person’s estimate at a time. For a partner, have their return and Saskatchewan form SK428 ready.'),
    fullQuestion('statusChangedIn2025', PARTNER_QUESTIONS.statusChangedIn2025, v.statusChangedIn2025),
    question('children', 'Did you have dependent children in 2025?\n'+CHILD_QUESTIONS.dependentChildren, s.children),
    p('Choose child care, the Canada workers benefit or support payments in Your year. Enter a child’s caregiver or disability claims on Dependent children. Choose Other dependants for adult care, tuition transfers to you or medical expenses on line 33199.'),
    fullQuestion('hasDependants', PARTNER_QUESTIONS.hasDependants, v.hasDependants)];
}

function topicChoice(s: Employee, kind: string, id: string, title: string) {
  const item = tick(kind+'-'+id,title,s.chosen.includes(id));
  if (id === 'partner' || id === 'dependentChildren' || id === 'partnerTransfers' && coupled(s.draft) && s.children === 'true') {
    item.querySelector('input')!.disabled = true;
    item.querySelector('span')!.append(el('small',{},'From About you · edit there'));
  }
  return item;
}
const counter = (title: string, index: number, count: number) =>
  el('div', { class: 'kicker', id: 'part-count' }, title + ' · Step ' + (index + 1) + ' of ' + count);
export function year(s: Employee, i: number) {
  const [title, questions, groups] = yearPages[i]!;
  const choice = (id: string, label: string) => topicChoice(s,'year',id,label);
  const usual = ['rrsp', 'fhsa', ...yearPages.flatMap(([, entries]) => Object.keys(entries))];
  const name = s.draft.displayNames.first || s.draft.displayNames.last;
  const extra = Object.keys(categories['Other income, claims and special taxes'])
    .filter(id => ['extraTax', 'extraClaims'].includes(id) === !!i);
  return [counter('Your year', i, 2), h1(title),
    i ? el('fieldset', {}, el('legend', {}, 'Put money into an RRSP or first home savings account (FHSA)?'),
      choice('rrsp', 'RRSP'), choice('fhsa', 'FHSA')) :
      p((name ? 'Hi, ' + name + '! ' : '') + 'In 2025, did you do any of these? Tick all that apply. You can adjust the list next.', 'lead'),
    ...Object.entries(questions).filter(([id])=>id !== 'partnerTransfers' || coupled(s.draft)).map(([id, label]) => choice(id, label)),
    details(i ? 'More claims and past years' : 'More income and benefits',
      ...groups.flatMap(group => {
        const ids = Object.keys(categories[group as keyof typeof categories]).filter(id => !usual.includes(id));
        return ids.length ? [details(group, ...ids.map(id => choice(id, titles[id]!)))] : [];
      }), ...extra.map(id => choice(id, titles[id]!)))];
}

export function picker(s: Employee, opened: boolean) {
  const selected = s.chosen.map(id => div('item', topicChoice(s,'suggest',id,
    id === 't4Slips' ? 'Employment income · T4' : titles[id]!),
    id === 'cppElection' && !hasWork(s.chosen) && el('small', { role: 'alert' }, noWork),
    !supported(id) && el('small', { role: 'alert' }, 'Not in the app yet. BrightTax cannot give an estimate with this topic.')));
  const topic = (id: string) => {
    const label = topicChoice(s,'topic',id,titles[id]!);
    if (help[id]) label.querySelector('span')!.append(el('small', { class: 'topic-help' }, help[id]!));
    return label;
  };
  const list = details('More · Add something else',
    el('label', { class: 'field' }, el('b', {}, 'Find a slip or claim'), el('input', { type: 'search', placeholder: 'Try T4, tuition or rent' })),
    p('Read the whole list. Include anything you are unsure about, even if you received no slip.'),
    el('div', { id: 'list' }, ...Object.entries(categories).map(([group, items]) =>
      el('section', {}, h2(group), ...Object.keys(items).map(id => div('item',
        topic(id),
        !supported(id) && el('small', {}, 'Not in the app yet')))))));
  list.open = opened;
  const confirm = tick('listReviewed', statement, s.list === listSignature(s.chosen));
  confirm.querySelector('input')!.disabled = !opened;
  return [h1('Your slips'), p('Keep only the slips and situations you have. Untick anything that does not apply.', 'lead'),
    p('If you have nothing to enter, leave the list empty and confirm it after reading all the topics.'),
    coupled(s.draft) && p('This estimate leaves out pension splitting. If you or your partner are splitting a pension on Form T1032, select Pension splitting. BrightTax cannot estimate that return yet. A transfer of an unused pension credit is a separate choice.', 'notice'),
    p('Enter a payment only once. Use the slip if you received one. For a joint investment, choose its slip or the income without a slip and enter only your share.'),
    p('If your T5, T3, T5007 or T4E already covers an amount, select just the slip for it. This includes joint income, dividends, foreign amounts, capital gains and EI. Choose another topic for anything else that applies.'),
    p('Choose just the slip for amounts you entered on a T4A, T4A(OAS), T4A(P), T4RIF or T4RSP. This includes supplements, annuities, box 105 awards, box 131 income and payments from a former partner’s plan. Leave out a T4RSP or T4RIF with amounts only in box 35 or 37. Select other topics for anything else, including repayments.'),
    p('Enter foreign pension income, its treaty exemption and tax together under Foreign pensions. Choose Foreign income and tax for anything else that applies.'),
    ...selected, list, div('notice', confirm, el('small', { id: 'confirmHelp' }, opened ?
      'Check this only after reading every topic.' : 'Open More and read the whole list first.'))];
}

function decision(path:string, prompt:string, value?:string) {
  const control = fullQuestion(path,prompt,value);
  control.append(el('label',{class:'choice'},el('input',{name:path,type:'radio',value:'unsure',checked:value==='unsure'}),'Unsure'));
  return control;
}
export function check11(s: Employee, prefix: string) {
  const v = s.draft.values, path = prefix+'box11NeedsReview';
  return /[1-9]/.test(v[prefix+'box11'] ?? '') ? decision(path,spec('t5007Slips').prompt,v[path])
    : tick(path,'I checked box 11. There were no payments in that box.',v[path]==='false');
}
export function investments(s: Employee, id: SlipId | 'otherInterest' | 'dividendsWithoutSlip') {
  const checks = followUps(s, id);
  if (!checks.length) return [];
  return [h2('Check your investments'), ...checks.map(c => {
    if (!c.statements && c.path === 'jointInvestmentConditions') return decision(c.path,c.prompt!,s.draft.values[c.path]);
    if (!c.statements) {
      const [topic, index] = c.path.split('.');
      return question(c.path, steps[topic as SlipId].split(' ')[0] + ' ' + (Number(index)+1) + ' · ' + c.prompt, s.draft.values[c.path]);
    }
    return statements(s,c);
  })];
}

export function slips(s: Employee, id: SlipId) {
  const { common, more, stops, check, prompt, choices } = spec(id);
  return [h1(steps[id]), id === 't5007Slips' && p('Have your 2025 T5007 slips handy. Leave out box 12 and all names and addresses. Keep T4 code 77 on your T4.'),
    ...(id === 't4Slips' ? [details('Questions and instructions',
    ...[T4_AMOUNTS_HELP, T4_OPTIONS_HELP].flatMap(text => text.split('\n').map(line => p(line))))] : []),
    ...s.slips[id].map((saved, i) => {
      const prefix = id + '.' + i + '.';
      const value = (key: string) => s.draft.values[prefix + key];
      const box = (key: string) => choices[key] || key === 'joint'
        ? question(prefix + key, label(id,key), value(key), choices[key])
        : field(prefix + key, label(id,key), value(key), key === 'box29' ? 'numeric' : fieldAt(prefix + key) === 'string' ? 'text' : 'decimal');
      const reviewed = saved === signature(id);
      const confirm = tick('slip-' + i, confirmation(id), reviewed);
      const control = confirm.querySelector('input')!;
      const hint = el('small', { id: 'open-' + i, role: 'status' });
      control.setAttribute('aria-describedby',hint.id);
      const remaining = new Set<string>();
      function update() {
        control.disabled = !!remaining.size;
        hint.textContent = remaining.size ? 'Open ' + [...remaining].join(' and ') + ' before confirming this slip.' : '';
      }
      function group(title: string, keys: string[]) {
        const numbers = keys.filter(k => k.startsWith('box')).map(k => k.slice(3));
        const node = details(title + ' · ' + numbers.join(', '), div('grid', ...keys.map(box)));
        node.className = 'boxes';
        node.open = keys.some(key => !!value(key));
        if (!reviewed && !node.open) {
          remaining.add(title);
          node.classList.add('unread');
          node.ontoggle = () => {
            if (!node.open) return;
            node.classList.remove('unread');
            remaining.delete(title);
            update();
          };
          update();
        }
        return node;
      }
      const other = fullQuestion(prefix + check, prompt, value(check));
      const report = reportBox(id);
      const remove = btn('Remove slip ' + (i + 1), 'remove:' + i);
      remove.hidden = s.slips[id].length === 1 && (!report || value(report) !== 'C');
      return el('section', { id: 'row-' + i }, h2('Slip ' + (i + 1)),
        (id === 't5Slips' || id === 't3Slips') && div('', box('joint'),
          el('div', { id: prefix + 'share', hidden: value('joint') !== 'true' }, p(JOINT_ENTRY_HELP[id], 'notice'),
            id === 't5Slips' && p('Joint interest in box 13 · ' + JOINT_INVESTMENT_QUESTION.split('\n- ')[1]))),
        div('grid', ...common.filter(k => k !== 'joint').map(box)),
        id === 't4Slips' && el('fieldset', {}, el('legend', {}, boxLabel('box28')), ...exemptions.map((key, j) =>
          tick(prefix + key, ['CPP/QPP', 'EI', 'PPIP'][j]!, value(key) === 'true'))),
        !!more.length && group('More · boxes and codes', more),
        !!stops.length && group('Boxes BrightTax can’t use yet', stops),
        id === 't4Slips' && el('div', { id: prefix + 'medical', hidden: !value('box85') },
          question(prefix + 'claim85', askPremiums, value('claim85')),
          el('div', {id:prefix+'portion',hidden:value('claim85') !== 'true'},
            field(prefix+'portion85',portionPrompt,value('portion85')),
            p('Use the same 12 months in a row ending in 2025 as the rest of your medical claim.')),
          !s.chosen.includes('medicalExpenses') && btn('Add Medical expenses to Your slips', 'add-medical', 'outline')),
        id === 't5007Slips' ? div('', el('p',{id:prefix+'replace',hidden:value('box13')!=='A'},'Remove the copy this amended slip replaces.'),
          el('div',{id:prefix+'review'},check11(s,prefix))) : other,
        div('notice', hint, confirm), remove);
    }), btn('+ Add slip', 'add', 'outline'),
    !!reportBox(id) && el('div', { id: 'amended', hidden: !amended(id,s.draft.values) },
      tick(id + '.latest', latest(id), s.draft.values[id + '.latest'] === latest(id))), el('div', { id: 'investment-checks' }, ...investments(s,id))];
}

function statements(s: Employee, c: Omit<ClaimField,'page'>) {
  const [heading, ...notes] = c.prompt!.split('\n');
  const answer = s.draft.values[c.path];
  const benefit = /^benefits\.(ccb|cgeb|stable|cgebPartner)$/.test(c.path);
  const current=s.draft.subjects[c.path]===subject(s.draft,c.path);
  const items: HTMLElement[] = c.statements!.map((text,i) => tick(c.path + '-' + i, text, current && !!s.draft.ticks[c.path]?.[text]));
  if (c.path==='disabilityAmount.meetsConditions') {
    items.splice(1,0,details('When is an earlier approval still valid?',p(approvalHelp)));
    items.splice(2,0,details('If anyone claimed attendant or facility care for you, check the exceptions',...careOptions.map(text=>p(text))));
  }
  if (c.path === 'medicalExpenses.meetsConditions') {
    items.splice(6,2,details('CRA help · Meals, travel and accommodation · check both statements',items[6]!,items[7]!));
    items.splice(5,0,h2('Records and supporting documents'));
    items.splice(9,0,h2('Other claims'));
  }
  return el('fieldset', { id: c.path, tabindex: '-1' },
    el('legend', {}, heading!), ...notes.map(line => p(line)),
    p('Tick every statement you can confirm. When you continue, an unticked statement means No.'),
    ...items,
    (c.path === 'benefits.ccb' || c.path === 'benefits.cgeb') && btn('Skip this payment','answer:'+c.path+':skip','outline'),
    benefit && btn('I’m unsure', 'answer:' + c.path + ':unsure', 'outline'),
    benefit && !!answer && p((answer === 'skip' ? 'Skipped.' : 'Unsure.') + ' Tick a statement to review this answer again.', 'notice'));
}

function expenseRules() {
  // Keep the engine's exclusions visible. Group the examples for each receipt.
  const points = INVESTMENT_EXPENSES_QUESTION.split('\n- ').slice(1).map(line=>p(line));
  return [...points.slice(0,2),details('Carrying charges',...points.slice(2,4)),
    details('Interest on borrowed money',...points.slice(4,8)),details('Other expenses',...points.slice(8,10)),
    h2('What to leave out'),...points.slice(10)];
}

export function expenseCheck(s:Employee) {
  const path = 'investmentExpenses.meetsConditions';
  const zero = claimFields(s.draft,'investmentExpenses').filter(c=>c.label).every(c => dollars(s.draft.values[c.path] ?? '') === '0.00');
  return decision(path,zero ? 'Are you claiming no investment expenses?' : INVESTMENT_EXPENSES_QUESTION.split('\n')[0]!,s.draft.values[path]);
}
export function claimPage(s: Employee, id: Claim) {
  const d = s.draft;
  const v = d.values;
  const care=id==='childCare' && v['childCare.hasOther']==='true' ? comparisons(s,true) : undefined;
  const deduction=id==='childCare' && careTransfers(s) ? ownCare(s) : undefined;
  const fields = claimFields(d,id);
  if (id === 'benefits' && v['benefits.skip'] === 'true') return [h1(steps[id]), p('You skipped this estimate.'),
    btn('Review benefit questions','resume-benefits','outline')];
  const nick = (key:string,label:string) => field('nickname.'+key,label+' nickname (optional)',d.displayNames[key],'text');
  const intro = {
    otherInterest:[p('Have your statements and notices of assessment or reassessment handy.'),
      p('Leave out registered plans, foreign income and anything already on a slip. Choose Foreign income and tax for foreign interest. Count each amount once. Enter 0.00 in a box if none.'),
      p('For a tax refund, enter just the interest. Leave that interest and reinvested interest out of the last box.')],
    dividendsWithoutSlip:[p('Have your dividend statements handy. Enter 0.00 for a type you did not receive.'),
      p(DIVIDENDS_WITHOUT_SLIP_QUESTION), p('If you do not know the type, check with the payer. BrightTax cannot estimate uncertain dividends.')],
    taxInstalments:[p('Use your CRA account, instalment reminder or payment summary and your own records.'),p(INSTALMENTS_QUESTION)],
    investmentExpenses:[p('Have your 2025 investment fee receipts and loan records handy.'),
      ...expenseRules()],
    partner:[p('Copy line 23600 from your partner’s 2025 return, even if you claim nothing for them. If you don’t know it, leave this page unfinished until you can check.'),
      nick('partner','Partner'),p('Only one of you can claim the partner amount. Check both returns before choosing.')],
    otherDependants:[p('List each person once. Include a parent or grandparent who lived with you even if healthy when checking eligibility.'),
      details('Who can I claim for?',...otherHelp.split('\n').map(line=>p(line))),p(noReturn),
      p('Use their own return for pension, RRSP and RRIF income. Leave their slips off your return.'),
      p('Use the same 12 months ending in 2025 for everyone. Medical expenses for your or your partner’s children under 18 at year-end belong on line 33099.')],
    dependentChildren:[p(noReturn),details('Who qualifies for SK428 line 58210?',...QUESTIONS.childAmountExceptions.ask.split('\n').map(text=>p(text))),...CHILD_QUESTIONS.dependentChildren.split('\n').slice(1).map(line=>p(line)),
      p(coupled(d) ? 'Only one of you can claim line 58210. If you both qualify, the partner with lower taxable income (line 26000) claims first. The other can use the unused amount on Schedule SK(S2).' :
        'Only one person can claim an eligible dependant. Check the conditions for each child and choose at most one eligible dependant.')],
    partnerTransfers:[p('Schedule 2 and Schedule SK(S2) · Check your partner’s return for unused age, pension, disability, caregiver, tuition and Saskatchewan child amounts.'),
      ...(v[claimant] === 'partner' ? [p('Your partner claims line 58210. If you choose No, this estimate leaves out the unused amount.', 'notice')] : []),
      ...(v['partnerTransfers.claim'] === 'true' ? [p('Copy the amounts before any transfer. Tick the types that apply. Enter 0.00 for a blank line.')] : [])],
    supportPayments:[p('Use the court order or written agreement and your records. Work out each person’s shortfall separately before adding amounts.'),
      p('For example, if one person paid $2,000 of $3,000 in child support due and another paid $20,000 in spousal support only, answer Yes below. Do not offset the shortfall against a different person’s payments.')],
    childCare:[p('The person with lower net income normally claims, even if their income is zero. If equal, agree who claims. If an exception applies, the higher earner works out their claim first.'),
      p('Compare both full-year incomes before lines 21400 and 23500. BrightTax works out yours.'),
      p('If you both claim, each person completes a separate Form T778.')],
    canadaWorkersBenefit:[p('Schedule 6 is part of your tax return. Complete it even if you only have RC210 advances.'),
      ...(coupled(d) ? [p('Only one partner can claim the basic benefit. That person reports both RC210 box 10 totals. If neither claims it, agree who reports both. Each person reports their own box 11.')] : [])],
    donations: [p('Enter only the eligible amounts you choose to claim this year. Your T4 box 46 gifts are already included.'),
      ...payrollGifts(d).flatMap((amount,i) => amount ? [p('T4 slip '+(i+1)+' · box 46 · '+amount+' · already included','notice')] : []),
      p(DONATIONS_CARRYFORWARD_WARNING)],
    rdspRepayment:[...rdspSlips(d).map(text=>p(text+' is already included on line 12500. Enter only repayments below.','notice')),
      p('Use your own repayment record. A payment from a plan belongs on the beneficiary’s return. Check the special situations in Last checks even if there was no slip.')],
    disabilityAmount: [
      p('A CPP disability pension, workers’ compensation or a doctor’s note does not count as CRA approval of Form T2201.'),
      p('Still waiting for a decision? Leave this claim out for now. You can add it later if the CRA approves it for 2025.'),
      btn('Continue without this claim','no-disability','outline'),
      p('If a partner or supporting relative claims your unused amount, they enter it on their own return.')],
    disabilitySupports: [p(once),
      ...(needsMedical(d) ? [p(medicalHelp,'notice'),btn('Add Medical expenses','add-medical','outline')] : []),
      details('Eligible costs and documents',...DISABILITY_SUPPORTS_HELP.split('\n').map(line=>p(line))),
      el('a',{href:officialURL(DISABILITY_SUPPORTS_URL),target:'_blank',rel:'noopener noreferrer'},'CRA disability supports list (opens canada.ca)')],
    medicalExpenses: [...(d.selected.includes('disabilitySupports') ? [p(once),...(d.selected.includes('t4Slips') ? [p(medicalHelp)] : [])] : []),p('Choose 12 months in a row ending in 2025. Check each receipt, then enter one total. Keep private details off this page.'),
      el('a', { href: officialURL(MEDICAL_ELIGIBLE_EXPENSES_URL), target: '_blank', rel: 'noopener noreferrer' },
        'CRA list of eligible expenses and records (opens canada.ca)'),
      ...premiums(d,true).map(({slip, amount}) => p('T4 slip ' + slip + ' · eligible portion of box 85 · ' + amount + '. Include these premiums once in the total below. BrightTax does not add them.', 'notice'))],
    tuition: [p('Use your 2025 certificates and your 2024 notice of assessment or reassessment. Enter 0.00 if you have no unused amount or limit.'),
      p('Look for the message about unused amounts you can carry forward to 2025. Copy the federal and Saskatchewan amounts separately. Find your Canada training credit limit for 2025 on your latest notice.'),
      details('Which fees and unused amounts count?', p(TUITION_QUESTION))],
    studentLoanInterest: [p('Use your interest receipt or loan statement. Leave out the part of your payment that repaid the loan itself.')],
    benefits: [p('July 2026 to June 2027 · This optional estimate is separate from your refund. It leaves out provincial credits and one-time payments.'),
      ...(v['benefits.hasChildren'] === 'true' ? [details('How to count shared custody',...BENEFIT_QUESTIONS.sharedCustody.slice(1).map(line=>p(line))),p('Check each child for July 2026. Only the nicknames carry over. Adding or removing a child here leaves your 2025 tax claims alone.')] : [])],
  };
  function render(c: ClaimField): HTMLElement[] {
    const path = c.path;
    if (c.derived) return [];
    if (id==='otherDependants') {
      if (path.endsWith('.adultClaim')) return [question(path,c.prompt!,v[path]),
        ...(v[path]==='true' ? [details('Which claim applies?',...fields.filter(f=>f.path.startsWith(path.slice(0,-10)) &&
          /\.(eligibleClaim|federalCaregiver|saskatchewanAmount)$/.test(f.path)).flatMap(f=>f.prompt!.split('\n').map(line=>p(line))))] : [])];
      if (path.endsWith('.care.saskatchewanAmount')) return [question(path,c.prompt!.split('\n')[0]!,v[path],c.choices,c.labels)];
      if (path.endsWith('.care.federalCaregiver')) return [question(path,c.prompt!.split('\n')[0]!,v[path]),
        ...(v[path]==='true' ? [p('You chose line 30450. You cannot also claim this person as an eligible dependant.','notice')] : [])];
      if (c.label) return [div('',path.endsWith('.line109') && p('If they did not claim medical expenses or did not file, work out the threshold from their net income. A blank row 109 does not mean zero.'),
        field(path,c.label,v[path],'decimal'),details('What to copy',...c.prompt!.split('\n').map(line=>p(line))))];
    }
    if (path.endsWith('.disabilityClaim') || path.startsWith('otherDependants.') && path.endsWith('.transferClaim'))
      return [p(approval),question(path,c.prompt!,v[path])];
    if (path.endsWith('.eligibleClaim')) return [question(path,c.prompt!,v[path]),...(v[path]==='true' ?
      [p('You chose the eligible dependant claim. Line 30450 is unavailable for the same person. Check the Saskatchewan choices separately.','notice')] : [])];
    if (path.endsWith('.transfer.careExpenses') && id==='childCare') {
      const amount=deduction?.deduction;
      return [h2('Child '+(Number(path.split('.')[1])+1)+' · disability transfer'),
        p(amount===undefined ? deduction?.issue?.message ?? 'Finish the child care entries and statements to see your own deduction.' :
          'Your own T1 line 21400 for all children · '+amount+'. Enter this child’s share of your line 21400 plus any amounts claimed for this child on another return. Enter zero only if nobody claimed any, including you.','notice'),
        field(path,c.label!,v[path],'decimal'),details('What to include',p(c.prompt!))];
    }
    if (path.endsWith('.careChecked')) {
      if (id==='dependentChildren') return [p('You removed the child care deduction from this return. Check the total claimed for this child. Leave out care you no longer claim. Keep any care still claimed on another return.','notice'),
        tick(path,c.prompt!,v[path]==='true')];
      const confirm=tick(path,c.prompt!,deduction?.deduction!==undefined && v[path]==='true');
      confirm.querySelector('input')!.disabled=deduction?.deduction===undefined;
      return [confirm];
    }
    if (path==='medicalExpenses.forOthers') return [question(path,c.prompt!,v[path]),
      el('div',{id:'other-medical',hidden:v[path]!=='true'},p('Enter those amounts once in Other dependants.'),
        !d.selected.includes('otherDependants') && btn('Add Other dependants','add-dependants'))];
    if (c.option) return [tick(path,c.prompt!,v[path]==='true')];
    if (c.statements) return [statements(s,c)];
    if (path.endsWith('.confirm')) {
      const ticked = v[path] === claimSignature(d,id);
      const confirm = tick(path,c.prompt!,ticked);
      const control = confirm.querySelector('input')!;
      const hint = el('small', { role: 'status' });
      if (more.length && !ticked && !group.open) {
        control.disabled = true;
        hint.textContent = 'Open More and check the other amounts before confirming.';
        group.ontoggle = () => {
          if (!group.open) return;
          control.disabled = false;
          hint.textContent = '';
        };
      }
      return [div('notice',c.warning && p(c.warning),hint,confirm)];
    }
    if (path==='childCare.expenses') return [
      div('',p('Count only payments for eligible care given in 2025. BrightTax does not keep receipts.'),
        p('Enter only payments you have receipts for. If a receipt is missing, ask the provider for one before including the payment. If you cannot get one, check with the CRA before relying on a deduction. Keep your receipts yourself.'),
        field(path,c.label!,v[path],'decimal'),details('What to include',...c.prompt!.split('\n').map(text=>p(text)))),
      details('Check the exceptions',...[...(v['childCare.hasOther']==='true' ? [CHILD_CARE_QUESTIONS.claimed,CHILD_CARE_QUESTIONS.situation] : []),
        CHILD_CARE_QUESTIONS.program].flatMap(text=>text.split('\n').map(line=>p(line))))];
    if (path==='childCare.exceptions') return [...(care?.incomes ?? []).map(text=>p(text,'notice')),p('Choose No only if the other person has no claim and you have no qualifying weeks or months.'),
      question(path,c.prompt!,v[path])];
    if (path==='partner.netIncome') return [div('',field(path,c.label!,v[path]),details('What to include',p(c.prompt!)),
      p(QUESTIONS.partnerNonResident.message),
      el('a',{href:officialURL('https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/ctb9.html'),target:'_blank',rel:'noopener noreferrer'},
        'Canada Child Benefit with a non-resident partner · CTB9 (opens canada.ca)'))];
    if (c.label) return [div('', field(path,c.label,v[path],fieldAt(path) === 'number' ? 'numeric' : 'decimal'),
      c.prompt && c.prompt !== c.label && details('What to include', ...c.prompt.split('\n').filter(Boolean).map(text => p(text))))];
    if (path === 'investmentExpenses.meetsConditions') return [el('div',{id:'expense-check'},expenseCheck(s))];
    if (path.endsWith('.joint') && (id === 'otherInterest' || id === 'dividendsWithoutSlip'))
      return [decision(path,c.prompt!,v[path]),el('div',{id:'share-help',hidden:v[path]!=='true'},p(JOINT_ENTRY_HELP[id]),
        id==='otherInterest' && p(JOINT_INVESTMENT_QUESTION.split('\n- ')[1]!))];
    if (!c.choices && ['disabilitySupports','childCare','supportPayments','canadaWorkersBenefit'].includes(id))
      return [fullQuestion(path,c.prompt!,v[path])];
    return [question(path,c.prompt!,v[path],c.choices,c.labels ?? (path === claimant ? claimantOptions : path.endsWith('.claim') ? childClaims : undefined))];
  }
  const more = fields.filter(c => c.more);
  const group = details('More · other amounts', ...more.flatMap(render));
  group.className = 'claim-more';
  group.open = more.some(c => !!v[c.path]);
  const notice = fields.filter(c => ['tuition.unusedFederal','tuition.unusedSaskatchewan','tuition.trainingCreditLimit'].includes(c.path));
  const july = id === 'benefits';
  const list = july ? 'benefits.children' : 'dependentChildren';
  const rows = id !== 'childCare' && fields.some(c => c.path.startsWith(list+'.0.'));
  return [h1(steps[id]), ...intro[id], ...fields.flatMap(c => {
    if (id==='childCare' && v['childCare.hasOther']==='true' && !care?.incomes &&
        fields.findIndex(item=>item.path==='childCare.exceptions')<=fields.indexOf(c)) {
      if (c.path!=='childCare.exceptions') return [];
      const issue=care?.issue;
      return [p(issue?.message ?? 'Finish both income entries and the earlier checks to compare incomes.'),
        ...(issue ? [btn('Check my entry','edit:'+issue.page+':'+issue.box)] : [btn('Review my answers','review')])];
    }
    if (c.path.endsWith('.careGroup')) {
      const index = Number(c.path.split('.')[1]);
      const name = d.displayNames['child'+index];
      return [...(index===0 ? [h2('Children on Form T778'),
        ...CHILD_CARE_QUESTIONS.children.split('\n').slice(1,-1).map(line=>p(line))] : []),
        ...(name ? [p('Child '+(index+1)+' · '+name)] : []), ...render(c)];
    }
    if (c.path.endsWith('.adultClaim')) {
      const i=Number(c.path.split('.')[1]);
      return [h2('Dependant '+(i+1)),btn('Remove this person','remove-child:'+i),...render(c)];
    }
    const match = /^(dependentChildren|benefits\.children)\.(\d+)\.(netIncome|include)$/.exec(c.path);
    if (match) {
      const index = Number(match[2]);
      const key = (july ? 'july' : 'child') + index;
      const label = (july ? 'July 2026 · Child ' : 'Child ')+(index+1);
      const title = d.displayNames[key] ? label+' · '+d.displayNames[key] : label;
      return [h2(title),nick(key,label),...(july || d.counts[list]! > 1 ? [btn('Remove this child','remove-child:'+index)] : []), ...render(c)];
    }
    if (c.more) return c === more[0] ? [group] : [];
    if (notice.includes(c)) return c === notice[0] ? [el('fieldset', {},el('legend',{},'Your 2024 notice of assessment'),...notice.flatMap(render))] : [];
    return render(c);
  }),...(id==='otherDependants' ? [btn('Add another person','add-child','outline'),...(!d.selected.includes('medicalExpenses') && d.selected.includes('t4Slips') ? [btn('Add Medical expenses','add-medical','outline')] : [])] : []),...(rows ? [btn('Add another child','add-child','outline')] : []),
    ...(id === 'otherInterest' || id === 'dividendsWithoutSlip' ? [el('div',{id:'investment-checks'},...investments(s,id))] : [])];
}

export function contributions(s: Employee) {
  const entry = (key: string) => field('rrsp.' + key, rrsp[key as keyof typeof rrsp], s.draft.values['rrsp.' + key]);
  return [h1(steps.rrsp), p('Schedule 7 · Use your receipts and latest notice of assessment or reassessment or Form T1028. Enter 0.00 where the amount is zero.'),
    div('grid', ...Object.keys(rrsp).filter(k => k !== 'amountToDeduct').map(entry)),
    el('fieldset', {}, el('legend', {}, 'How much do you want to deduct?'),
      ...['maximum','amount'].map(k => el('label', { class: 'choice' },
        el('input', { type: 'radio', name: 'deduction', value: k, checked: s.deduction === k }),
        k === 'maximum' ? 'The maximum allowed' : 'A specific amount, including zero'))),
    el('div', { id: 'chosen-amount', hidden: s.deduction !== 'amount' }, entry('amountToDeduct'))];
}

function rdspCheck(s: Employee) {
  const name = 'questions.rdspIncome';
  const boxes = rolloverBoxes(s.draft);
  const check = fullQuestion(name,QUESTIONS.rdspIncome.ask,s.draft.values[name]);
  if (!boxes.length) return [check];
  check.append(el('label', { class: 'choice' }, el('input', { type:'radio', name, value:'unsure',
    checked: s.draft.values[name] === 'unsure' }), 'Unsure'));
  return [p('Check ' + boxes.join(' and ') + '.'),
    p('Does any of this amount come from the RRSP or RRIF of a person who died and go into an RDSP?'),
    p('Answer Yes below for a transfer or any other point that applies. Yes and Unsure both stop the estimate.'), check];
}

export function last(s: Employee, part: number) {
  const pages = checks(s);
  const compare=pages[part]!.some(group=>group.ids.some(id=>calculatedChecks.some(key=>key===id)));
  const current=compare ? comparisons(s) : undefined;
  if (compare && !current?.facts) {
    const issue=current?.issue;
    return [h1('Finish the earlier entries first'),p('BrightTax needs the figures from your return before you can answer these checks.'),
      issue && p(issue.message), issue && btn('Check my entry','edit:'+issue.page+':'+issue.box),btn('Review my answers','review')];
  }
  return [counter('Last checks', part, pages.length),
    ...pages[part]!.map(({ title, ids }, i) =>
      el('section', { class: 'scope-group' }, i ? h2(title) : h1(title),
        !i && !compare && p('Answer each question or choose “None of these apply to me” for a whole group.', 'lead'),
        ...ids.flatMap(id => id === 'rdspIncome' ? rdspCheck(s) : [
          ...calculatedChecks.filter(key=>key===id).flatMap(key=>current?.facts?.[key].map(text=>p(text,'notice')) ?? []),
          id === 'foreignPropertyReporting' && p('For Form T1135, count the total cost at any one time, even for property you still own. Include foreign bank accounts and non-registered foreign shares held through a Canadian broker.'),
          id === 'cpt30ElectionOrRevocation' && p('Include an earlier election still in effect or a midyear stop or restart, even if box 28 is blank.'),
          fullQuestion('questions.' + id, QUESTIONS[id].ask, s.draft.values['questions.' + id]),
        ]),
        ids.length > 1 && btn('None of these apply to me', 'none:' + i, 'outline')))];
}

function claimReview(s: Employee,c: ClaimField) {
  const d = s.draft;
  const v = d.values[c.path];
  const match = /^(dependentChildren|otherDependants|benefits\.children)\.(\d+)\./.exec(c.path);
  const nick = match && match[1]!=='otherDependants' && d.displayNames[(match[1] === 'dependentChildren' ? 'child' : 'july')+match[2]];
  const prefix = match && !c.path.endsWith('.careGroup') ? (match[1]==='otherDependants'?'Dependant ':'Child ')+(Number(match[2])+1)+(nick ? ' · '+nick : '')+' · ' : '';
  const title = prefix+(c.label ?? c.prompt!.split('\n')[0]!);
  const labels: Record<string,string> = c.labels ?? (c.path === claimant ? claimantOptions : match && c.path.endsWith('.claim') ? childClaims : {});
  const answer = v ?? (c.statements && d.ticks[c.path] &&
    c.statements.every(text => Object.hasOwn(d.ticks[c.path]!,text)) ?
    String(c.statements.every(text => d.ticks[c.path]?.[text])) : undefined);
  return row(title,!answer ? 'Blank' : Object.hasOwn(labels,answer) ? labels[answer]! :
    answer === 'true' ? 'Yes' : answer === 'false' ? 'No' : answer);
}

export function reviewPage(s: Employee) {
  const todo = pending(s);
  const person = nameOf(s);
  const v = s.draft.values;
  const topics = s.chosen.map(id => titles[id]).join(' · ') || 'None selected';
  const pretty = (value?: string) => value === 'true' ? 'Yes' : value === 'false' ? 'No' : value || 'Blank';
  return [h1(person ? 'Review for ' + person : 'Review'), p('Check your answers before asking for an estimate.', 'lead'),
    ...(s.chosen.includes('benefits') && v['benefits.skip'] === 'true' ? [p('You skipped the separate benefit estimate.')] : []),
    ...(omittedTransfer(s.draft) ? [p('Your partner claims line 58210. You chose not to include any unused amount.', 'notice')] : []),
    ...(['trainingCreditClaimed','transferredOut'] as const).flatMap((key,i) => s.chosen.includes('tuition') && v['tuition.' + key] &&
      v[i ? 'tuition.transfer' : 'tuition.claimTraining'] === 'false'
      ? [p('Left out of this estimate · ' + (i ? 'Tuition transfer' : 'Canada training credit claim'), 'notice')] : []),
    ...(todo.length ? [div('notice', h2('Still to finish'), ...todo.map(({ step, box }) =>
      btn(steps[step] + ' · In progress', 'edit:' + step + ':' + box)))] : []),
    ...Object.keys(steps).filter(id => supported(id) && !reviewSteps(s).includes(id) &&
      Object.keys(v).some(k => k === id || k.startsWith(id + '.'))).map(id => p('Left out of this estimate · ' + titles[id], 'notice')),
    ...reviewSteps(s).map(step =>
      el('section', {}, div('row', h2(steps[step]), btn('Edit', 'edit:' + step, 'link')),
        step === 'pick' ? p(s.list === listSignature(s.chosen) ? 'You confirmed that none of the other topics apply' : 'Confirm the whole list.') :
        step === 'year' ? p(topics) : details('View entries',
          ...step === 'scope' ? checks(s).flat().flatMap(g => g.ids.map(id => row(QUESTIONS[id].ask.split('\n')[0]!, pretty(v['questions.' + id])))) :
            step === 'about' ? [row('Province', s.province), row('Birth year', pretty(v.birthYear)), row('Birth month', months[Number(v.birthMonth)-1] ?? 'Blank'),
              row('Marital status', v.maritalStatus === 'commonLaw' ? 'Common-law' : pretty(v.maritalStatus)), row('Dependent children', pretty(s.children)),
              ...['residentOfSaskatchewanAllYear', 'questions.' + residence, 'statusChangedIn2025', 'hasDependants'].map((key,i) =>
                row(['Saskatchewan all year', 'Outside Saskatchewan at the end of 2024', 'Status changed', 'Other dependant claims'][i]!, pretty(v[key])))] :
            step === 'foreignPensions' ? foreignReview(withBlanks(s)) :
            isPension(step) ? pensionReview(s.draft,step) :
            isClaim(step) ? claimFields(s.draft,step).filter(c => !c.derived && !c.path.endsWith('.confirm')).map(c=>claimReview(s,c)) :
            step === 'rrsp' ? Object.entries(rrsp).map(([k,text]) => row(text,
              k === 'amountToDeduct' && s.deduction === 'maximum' ? 'Maximum' : pretty(v['rrsp.' + k]))) :
            Object.entries(v).filter(([key,value]) => key.startsWith(step + '.') && !key.endsWith('.latest') && value).map(([path,value]) => {
              const [,index,key,sub] = path.split('.');
              const title = key === 'treatyExempt' ? 'Treaty exemption' : key === 'claim85' ? askPremiums : label(step as SlipId,key!);
              return row('Slip ' + (Number(index) + 1) + ' · ' + title + (sub ? ' · ' + sub : ''), pretty(value));
            }))))];
}
