import { foreignPage, updateForeign } from './foreignPage';
import { conditionalMoney, foreign } from './foreignPensions';
import { isPaper, isPension, isPensionRows, papers, prefixes } from './pensions';
import { pensionPage, updatePensionPage } from './pensionPages';
import { beforeEdit, invalidateAnswers, typeValue, settleEdit } from './dependencies';
import { claimSignature, confirmations, isClaim } from './claims';
import { answerNone, tick, type Page } from './answers';
import { finish } from './entries';
import { afterScope, hasFinalChecks, answerComparison, checks, choose, changeAssistanceSlip, changeChild, startJulyList, syncFamily, employeeResult, fresh, issues, order, pending, resize, followUps, migrate, withBlanks, steps, validEmployee, type Step } from './employee';
import { assistance, assistanceQuestion, comparisonIncome, detailsConfirmed, partnerSlips, removeAssistance } from './assistance';
import { assistanceAllocation, assistanceComparison, assistanceNote, assistancePage } from './assistancePage';
import { supported } from './forms';
import { amended, latest, reportBox, fieldsFor, isSlip, signature, spec } from './slips';
import { confirmList, listSignature } from './scope';
import { localCopy, type Removal } from './storage';
import { check11, expenseCheck, claimPage, aboutYou, contributions, investments, last, nameOf, picker, reviewPage, slips, welcome, year } from './pages';
import { btn, div, el, p } from './elements';
import { nextSteps, resultPage } from './result';
import type { ScreenResult } from './estimate';
import type { Problem } from '../../engine/input/types';

const app = document.querySelector('main')!;
function browserLock() {
  try {
    const locks = navigator.locks;
    if (!locks) return;
    // Drain pending edits under one lock, including any typed during the wait.
    const queue: Array<(held: boolean) => void> = [];
    const drain = (held: boolean) => queue.splice(0).forEach(run => run(held));
    const request = (key: string, change: () => boolean) => new Promise<boolean>(resolve => {
      queue.push(held => {
        try { resolve(held && change()); } catch { resolve(false); }
      });
      if (queue.length === 1) locks.request(key, () => drain(true)).catch(() => drain(false));
    });
    return Object.assign(request, { discard: () => drain(false) });
  } catch { /* Storage may be available even if Web Locks are blocked. */ }
}
const lock = browserLock();
const limited = lock ? '' : 'Keep just one copy open. This browser cannot prevent two tabs from overwriting each other’s answers.';
const reviewNotice = 'Your entries are here. Review Last checks again before getting an estimate.';
let migrating = false;
const store = localCopy(() => window.localStorage, validEmployee, lock, raw => {
  const converted = migrate(raw);
  migrating = !!converted && converted.list!==listSignature(converted.chosen);
  return converted;
}, () => window.sessionStorage, removedElsewhere);
const loaded = store.load();
let s = loaded.status === 'loaded' ? loaded.draft : fresh();
settleEdit(s);
let started = loaded.status === 'loaded';
if (started) {
  const previous = s.chosen.join();
  syncFamily(s);
  if (s.chosen.join()!==previous) {
    invalidateAnswers(s,'scope.changed');
    s.place='about';
    s.part=0;
  }
}
// Older files let the person confirm slips with whole groups unopened.
// Revisit the related checks when reading such a confirmation.
for (const id of Object.keys(s.slips)) if (isSlip(id) && s.slips[id].some(text => text && text !== signature(id))) {
  invalidateAnswers(s,id+'.selected');
}
let incompatible = loaded.status === 'incompatible';
let saving = !incompatible && loaded.status !== 'unavailable';
let warning = incompatible ? 'The saved answers are unreadable or from another version. They have not been overwritten.' :
  saving ? limited : 'Saving is unavailable in this browser. Closing this file will lose these answers.';
let result: ScreenResult | undefined;
let page: Step | 'home' = 'home';
let part = 0;
let editing = false;
let opened = false;
let generation = 0;
const byName = (key: string) => document.getElementsByName(key)[0] as HTMLInputElement | undefined;
const status = el('div', { role: 'alert', class: 'wrap screen' });
const writing = el('div', { role: 'status', class: 'wrap screen' });
app.before(status, writing);
let saves = 0;
window.addEventListener('beforeunload', e => {
  if (saves && !store.protectedWrite()) {
    e.preventDefault();
    e.returnValue = true;
  }
});
function conflict() {
  saving = false;
  warning = 'Your latest answers could not be saved. The saved copy may have changed in another tab. Keep this page open and check the other copy.';
  const control = byName('save');
  if (control) control.checked = false;
  status.textContent = warning;
}
function removedElsewhere(reason: Removal) {
  lock?.discard();
  if (reason === 'clear') resetReturn();
  else conflict();
}
function resetReturn() {
  generation++;
  migrating = incompatible = started = false;
  s = fresh();
  warning = limited;
  result = undefined;
  saving = true;
  go('home');
}
window.addEventListener('storage',store.checkRemoval);
window.addEventListener('pageshow',store.checkRemoval);
window.addEventListener('focus',store.checkRemoval);
document.addEventListener('visibilitychange',store.checkRemoval);

async function save() {
  if (migrating) return;
  if (!started || !saving || incompatible) { status.textContent = warning; return; }
  const current = generation;
  if (!saves++) {
    app.setAttribute('aria-busy', 'true');
    writing.textContent = 'Saving… Keep this file open.';
  }
  const saved = await store.save(s);
  // A queued writer can see the old revision just after the lock changes hands.
  setTimeout(store.checkRemoval,100);
  if (!--saves) {
    app.setAttribute('aria-busy', 'false');
    writing.textContent = '';
  }
  if (!saved && generation === current && saving) {
    conflict();
  }
  status.textContent = warning;
}

function focusBox(key: string) {
  const node = byName(key) ?? document.getElementById(key) ?? app.querySelector<HTMLElement>('h1')!;
  for (let parent = node.parentElement; parent; parent = parent.parentElement)
    if (parent instanceof HTMLDetailsElement) parent.open = true;
  if (key.endsWith('.confirm') && byName(key)?.disabled) {
    app.querySelector<HTMLElement>('.claim-more summary')?.focus();
  } else if ((key.startsWith('slip-') || key.endsWith('.reviewed')) && byName(key)?.disabled) {
    node.closest('section')?.querySelector<HTMLElement>('.unread summary')?.focus();
  } else if (key === 'listReviewed' && byName(key)?.disabled) {
    app.querySelector<HTMLElement>('summary')?.focus();
  } else node.focus();
}

function showErrors(problems: Problem[]) {
  app.querySelectorAll('.error,.mistakes').forEach(node => node.remove());
  app.querySelectorAll('[aria-invalid]').forEach(node => {
    node.removeAttribute('aria-invalid');
    node.removeAttribute('aria-describedby');
  });
  if (!problems.length) return;
  const summary = div('mistakes', el('b', {}, 'Check these entries'));
  summary.setAttribute('role', 'alert');
  for (const { field, message } of problems) {
    const key = field === 'list' ? 'listReviewed' : field;
    const input = byName(key);
    if (!input) continue;
    const id = 'err-' + key;
    const parent = input.closest('fieldset,.field,.check') ?? input;
    parent.after(el('span', { id, class: 'error' }, message));
    for (const node of document.getElementsByName(key)) {
      node.setAttribute('aria-invalid', 'true');
      node.setAttribute('aria-describedby', id);
    }
    summary.append(btn(message, 'focus:' + key));
  }
  app.querySelector('h1')!.after(summary);
  const key = problems[0]!.field;
  focusBox(key === 'list' ? 'listReviewed' : key);
}

function parts(step: Step) {
  return step === 'year' ? 2 : step === 'scope' ? checks(s).length : 1;
}

function draw(box = '') {
  const clear = div('screen clear', btn('Clear my answers', 'clear'));
  if (page === 'home') {
    app.replaceChildren(...welcome(started, incompatible), ...(!incompatible && started ? [clear] : []));
  } else {
    const route = order(s);
    const index = route.indexOf(page);
    const aside = el('aside', {}, div('kicker', nameOf(s) ? nameOf(s) + '’s 2025 estimate' : '2025 estimate'),
      ...route.map((step, i) => el('div', { class: 'step', 'aria-current': step === page ? 'step' : false },
        el('span', {}, String(i + 1)), div('', steps[step], (supported(step) || step===assistance) && el('small', { class: 'status' },
          s.draft.finished[step] ? 'Done' : page === step || Object.keys(s.draft.values).some(k => k.startsWith(step + '.')) ? 'In progress' : 'Not started')))));
    const keepMoreOpen = page === 'tuition' && box.startsWith('tuition.') &&
      app.querySelector<HTMLDetailsElement>('.claim-more')?.open;
    const body = page === foreign ? foreignPage(withBlanks(s)) : isSlip(page) ? slips(s, page) : isClaim(page) ? claimPage(s,page) : isPension(page) ? pensionPage(s.draft,page) : {
      about: () => aboutYou(s, saving), year: () => year(s, part), pick: () => picker(s, opened),
      rrsp: () => contributions(s), scope: () => last(s, part), socialAssistance: () => assistancePage(s), review: () => reviewPage(s),
      result: () => resultPage(result!, nameOf(s), s), next: nextSteps,
    }[page]();
    const next = page === 'review' ? pending(s).length ? 'Finish next item' : 'See estimate' :
      page === 'result' ? 'What to do next' : editing && part === parts(page)-1 ? 'Back to review' : 'Continue';
    const nav = div('bottom screen', btn('← Back', 'back'), page === 'benefits' ? btn('Skip this benefit', 'skip-benefits') : supported(page) && btn('Skip for now', 'skip'),
      page === 'next' || (page === 'result' && result?.status !== 'estimate') ? btn('Review', 'review', 'outline') :
      !(page === 'about' && s.province !== 'Saskatchewan') && btn(next + ' →', 'next', 'primary'));
    if (page === 'result' && result?.status !== 'error') for (const step of s.draft.selected) if (supported(step))
      for (const c of followUps(s,step)) c.statements?.forEach((text,i) => {
        if (!s.draft.values[c.path] && s.draft.ticks[c.path]?.[text] === false)
          body.push(div('notice', p('Statement left unticked · ' + text), btn('Check my answer', 'edit:' + step + ':' + c.path + '-' + i)));
      });
    app.replaceChildren(div('layout', aside, el('form', { autocomplete: 'off', novalidate: true },
      div('mobile', 'Step ' + (index+1) + ' of ' + route.length + ' · ' + steps[page]), ...body, nav)), clear);
    if (keepMoreOpen) app.querySelector<HTMLDetailsElement>('.claim-more')!.open = true;
    if (page === 'pick') {
      const more = app.querySelector('details')!;
      more.ontoggle = () => {
        if (!more.open || page !== 'pick') return;
        opened = true;
        if (more.querySelector<HTMLInputElement>('input[type=search]')!.value.trim()) return;
        byName('listReviewed')!.disabled = false;
        document.getElementById('confirmHelp')!.textContent = 'Check this only after reading every topic.';
      };
    }
  }
  document.title = (page === 'home' ? 'Canada 2025' : steps[page]) + ' · BrightTax';
  window.scrollTo(0, 0);
  if (box) focusBox(box);
  else app.querySelector('h1')!.focus({ preventScroll: true });
  status.textContent = migrating ? reviewNotice : warning;
}

function go(to: Step | 'home', index = 0, box = '', push = true) {
  if (incompatible || !started) to = 'home';
  if ((to === 'result' || to === 'next') && !result) to = 'review';
  if (supported(to) && !order(s).includes(to)) to = 'pick';
  if (to===assistance && !order(s).includes(to)) to='scope';
  page = to;
  part = page === 'home' ? 0 : Math.min(index, parts(page) - 1);
  if (page === 'pick') opened = s.list === listSignature(s.chosen) || box.startsWith('topic-');
  if (page === 'home' || page === 'review') editing = false;
  if (page === 'review') pending(s);
  if (page !== 'home') {
    s.place = page === 'result' || page === 'next' ? 'review' : page;
    s.part = part;
    save();
  }
  if (push) history.pushState({ page, part, editing, generation }, '');
  draw(box);
}

function edit(step: Step, box = '') {
  editing = true;
  const i = step === 'scope' ? checks(s).findIndex(groups => groups.some(g => g.ids.some(id => 'questions.' + id === box))) : -1;
  go(step, Math.max(i, 0), box);
}

function advance(acceptUnchecked = false) {
  settle();
  if (page === 'home' || page === 'next') return;
  if (page === 'result') return go('next');
  if (page === 'review') {
    const todo = pending(s)[0];
    if (todo) return edit(todo.step, todo.box);
    result = employeeResult(s);
    if (!result) return go(pending(s).length ? 'review' : 'pick');
    if (result.status === 'invalid' && result.problems.length) {
      const first = result.problems[0]!;
      if (Object.hasOwn(steps, first.page) && first.page !== 'review') {
        edit(first.page as Step, first.box);
        return showErrors(result.problems.filter(p => p.page === first.page).map(p => ({ field: p.box, message: p.message })));
      }
    }
    return go('result');
  }
  // Only a deliberate Continue reviews the visible statements. Skip never does.
  const unchecked: HTMLInputElement[] = [];
  if (supported(page)) for (const c of followUps(s,page)) c.statements?.forEach((text,i) => {
    const input = byName(c.path + '-' + i);
    if (!input || s.draft.values[c.path]) return;
    tick(s.draft,c.path,text,input.checked);
    if (!input.checked) unchecked.push(input);
  });
  const problems = issues(s, page);
  const visible = problems.filter(p => p.field === 'list' || byName(p.field));
  if (visible.length) {
    const search = app.querySelector<HTMLInputElement>('input[type=search]');
    if (search?.value) { search.value = ''; change(search); }
    return showErrors(visible);
  }
  if (unchecked.length && !acceptUnchecked) {
    clearWarning();
    for (const box of unchecked) box.closest('details')?.setAttribute('open','');
    for (const box of unchecked) box.closest('label')!.append(el('b', { class: 'unticked' }, 'Unticked'));
    const childOnly = unchecked.every(box=>box.name.startsWith('benefits.children.'));
    const prompt = div('notice', p(childOnly ? 'An unticked statement means No. This child will be left out of that payment. You can still see your tax estimate.' :
      page === 'benefits' ? 'Unticked statements mean No. BrightTax cannot estimate this benefit, but you can still see your tax estimate.' :
      'BrightTax cannot give an estimate unless the unticked statements are true. Continue anyway to answer No.'),
      btn('Go back and tick', 'focus:' + unchecked[0]!.name, 'outline'), btn('Continue anyway', 'anyway', 'primary'));
    prompt.id = 'statement-warning';
    prompt.setAttribute('role','alert');
    unchecked[0]!.closest('fieldset')!.after(prompt);
    prompt.querySelector('button')!.focus();
    return;
  }
  const later = afterScope(s);
  if (page==='scope' && later.length && part===parts(page)-2 && hasFinalChecks(s)) {
    const next = editing ? later.find(step=>pending(s).some(item=>item.step===step)) : later[0];
    if (next) return go(next);
  }
  if (part + 1 < parts(page)) return go(page, part + 1);
  if (problems.length) return page===assistance ? draw(problems[0]!.field) : edit(page, problems[0]!.field);
  if (page === 'scope') s.checked = JSON.stringify(checks(s));
  finish(withBlanks(s), page);
  if (!editing && later.length && hasFinalChecks(s)) {
    if (page===later.at(-1)) return go('scope',parts('scope')-1);
    if (page==='scope') return go('review');
  }
  go(editing ? 'review' : order(s)[order(s).indexOf(page) + 1]!);
}

function confirmRemoval(control: HTMLElement, text: string, accept: () => void) {
  app.querySelector('#remove-prompt')?.remove();
  const keep = btn('Keep it', 'cancel-removal', 'outline');
  const remove = btn('Remove', 'confirm-removal', 'primary');
  const prompt = div('notice screen', p(text), keep, remove);
  prompt.id = 'remove-prompt';
  (control.closest('.item,.check') ?? control).after(prompt);
  keep.onclick = () => { prompt.remove(); control.focus(); };
  remove.onclick = () => { prompt.remove(); accept(); };
  keep.focus();
}

function clearWarning() {
  app.querySelectorAll('#statement-warning,.unticked').forEach(n => n.remove());
}

async function change(input: HTMLInputElement | HTMLSelectElement, confirmed = false) {
  if (store.checkRemoval() === 'clear') return;
  clearWarning();
  const { name, value } = input;
  const checked = input instanceof HTMLInputElement && input.checked;
  if (input.type === 'search') {
    const query = value.trim().toLowerCase();
    for (const item of app.querySelectorAll<HTMLElement>('#list .item'))
      item.hidden = !(item.textContent + ' ' + item.querySelector('input')!.name).toLowerCase().includes(query);
    for (const section of app.querySelectorAll<HTMLElement>('#list section'))
      section.hidden = !section.querySelector('.item:not([hidden])');
    byName('listReviewed')!.disabled = !!query || !opened;
    document.getElementById('confirmHelp')!.textContent = query ? 'Clear your search to read the full list.' : 'Read every topic before confirming.';
    return;
  }
  if (name === 'full') return;
  migrating = false;
  if (name === 'save') {
    saving = checked;
    warning = saving ? limited : await store.remove('stopSaving') ? '' : 'This browser could not remove the saved copy.';
    return save();
  }
  const topic = name.split('-')[1] ?? '';
  if (!confirmed && input instanceof HTMLInputElement && supported(topic) && !checked &&
      Object.keys(s.draft.values).some(k => k === topic || k.startsWith(topic + '.'))) {
    input.checked = true;
    return confirmRemoval(input, 'Leave out ' + steps[topic] + '? Your entries will be kept if you add them again.',
      () => { input.checked = false; change(input, true); });
  }
  result = undefined;
  const d = s.draft;
  const path = name.startsWith('nickname.') ? name.replace(/^nickname\.(child|july)(\d+)$/,(_,kind,i) =>
    (kind === 'july' ? 'benefits.children.' : 'dependentChildren.')+i+'.nickname').replace('nickname.partner','partner.nickname')
    : name.replace(/-\d+$/,'');
  const typing = input.type === 'text' && !name.startsWith('nickname.') && name !== 'first' && name !== 'last';
  const previous = typing ? undefined : beforeEdit(s);
  if (!typing && !name.startsWith('nickname.')) delete d.finished[page as Page];
  if (name.startsWith('nickname.')) d.displayNames[name.slice(9)] = value;
  else if (name === 'first' || name === 'last') d.displayNames[name] = value;
  else if (name === 'province' || name === 'children') s[name] = value;
  else if (name === 'listReviewed') s.list = confirmList(s.chosen, checked, opened,
    app.querySelector<HTMLInputElement>('input[type=search]')!.value);
  else if (name === 'deduction') {
    s.deduction = value;
    document.getElementById('chosen-amount')!.hidden = value !== 'amount';
  } else if (isSlip(page) && name.endsWith('.latest')) {
    d.values[name] = checked ? latest(page) : '';
  } else if (isSlip(page) && name.startsWith('slip-')) {
    const index = Number(name.slice(5));
    if (input.disabled) return;
    if (checked && fieldsFor(page).some(key => !byName(page + '.' + index + '.' + key))) {
      s.slips[page][index] = '';
      byName(name)!.checked = false;
      save();
      return showErrors([{ field: name, message: 'This page is missing a slip box. BrightTax cannot give an estimate.' }]);
    }
    s.slips[page][index] = checked ? signature(page) : '';
  }
  else if (/^(year|topic|suggest)-/.test(name)) {
    choose(s, name.split('-')[1]!, checked);
    if (page === 'pick') {
      const search = app.querySelector('input[type=search]') as HTMLInputElement;
      opened ||= app.querySelector('details')!.open;
      const query = search.value;
      draw();
      const current = app.querySelector('input[type=search]') as HTMLInputElement;
      current.value = query;
      change(current);
      focusBox(byName(name) ? name : name.replace('suggest-', 'topic-'));
    }
  } else if (isClaim(page) && confirmations.includes(name)) {
    d.values[name] = checked ? claimSignature(d,page) : '';
  } else if (supported(page) && name.includes('-')) {
    const [path,index] = name.split('-');
    const sentence = followUps(s,page).find(c => c.path === path)?.statements?.[Number(index)];
    if (sentence) tick(d,path!,sentence,checked);
  } else {
    if (input.type === 'checkbox' && name.endsWith('.box11NeedsReview')) {
      if (checked) d.values[name] = 'false';
      else delete d.values[name];
    } else if (typing) typeValue(s,name,value);
    else if (!answerComparison(s,name,value)) d.values[name] = input.type === 'checkbox' ? String(checked) : value;
    if (isSlip(page) && name.startsWith(page + '.') && !name.endsWith('.treatyExempt')) {
      const index = Number(name.split('.')[1]);
      const report = reportBox(page);
      if (report) {
        document.getElementById('amended')!.hidden = !amended(page,d.values);
        if (name.endsWith('.' + report)) app.querySelector<HTMLButtonElement>('[data-go="remove:' + index + '"]')!.hidden =
          s.slips[page].length === 1 && value !== 'C';
        if (name.endsWith('.joint')) document.getElementById(page + '.' + index + '.share')!.hidden = value !== 'true';
      }
      if (page === 't5007Slips') {
        const prefix = page+'.'+index+'.';
        if (name.endsWith('.box11')) document.getElementById(prefix+'review')!.replaceChildren(check11(s,prefix));
        if (name.endsWith('.box13')) document.getElementById(prefix+'replace')!.hidden = value !== 'A';
      }
      if (name.endsWith('.box85')) {
        const prefix = 't4Slips.' + index + '.';
        document.getElementById(prefix + 'medical')!.hidden = !value;
      }
      if (name.endsWith('.claim85')) document.getElementById('t4Slips.' + index + '.portion')!.hidden = value !== 'true';
    }
  }
  const cleared = typing ? new Set<string>() : invalidateAnswers(s,path,false,previous);
  if (name===assistanceQuestion && value==='false') removeAssistance(d);
  if (page === foreign) updateForeign(withBlanks(s));
  else if (isPension(page)) updatePensionPage(d,page,input);
  if ((page === 't3Slips' || page === 't5Slips') && (name.startsWith('slip-') ||
      (name.startsWith(page + '.') && !name.endsWith('.treatyExempt'))))
    document.getElementById('investment-checks')!.replaceChildren(...investments(s,page));
  if ((page === 'otherInterest' || page === 'dividendsWithoutSlip') && name.startsWith(page+'.')) {
    if (name.endsWith('.joint')) document.getElementById('share-help')!.hidden = value !== 'true';
    document.getElementById('investment-checks')!.replaceChildren(...investments(s,page));
  }
  if (page === 'investmentExpenses' && typing) document.getElementById('expense-check')!.replaceChildren(expenseCheck(s));
  if (name === 'children' || name === 'maritalStatus') syncFamily(s);
  if (name === 'benefits.hasChildren' && value === 'true') startJulyList(d);
  reflect(cleared);
  if (page===assistance && name===detailsConfirmed) draw(name);
  if (page === 'canadaWorkersBenefit' && name.endsWith('.advancedBasic') ||
      page === 'supportPayments' && input.type === 'text' ||
      page === 'childCare' && (input.type==='text' || input instanceof HTMLSelectElement) ||
      (page === 'dependentChildren' || page === 'benefits') && (input instanceof HTMLSelectElement || name.endsWith('.birthYear') || name.endsWith('.netIncome'))) {
    // Keep the live input so month and claim names can be typed with the keyboard.
    const current = input.closest('form > *')!;
    const open = [...app.querySelectorAll('form details')].map(node=>node.hasAttribute('open'));
    const fields = claimPage(s,page);
    const at = fields.findIndex(node => node.querySelector('[name="'+name+'"]'));
    if (at >= 0) {
      while (current.nextElementSibling && !current.nextElementSibling.classList.contains('bottom')) current.nextElementSibling.remove();
      current.after(...fields.slice(at+1));
      app.querySelectorAll('form details').forEach((node,i)=>{ if (open[i]) node.setAttribute('open',''); });
    }
  } else if (name === 'province' || name === 'tuition.claimTraining' || name === 'tuition.transfer' ||
      name === 'partner.hasRdsp' || name === 'partner.claimPartnerAmount' || name === 'partnerTransfers.claim' ||
      name.startsWith('partnerTransfers.use.') || name === 'supportPayments.direction' ||
      ['childCare.hasOther','childCare.sameIncome','childCare.exceptions','questions.childCareStudy',
        'canadaWorkersBenefit.claimBasic','canadaWorkersBenefit.claimDisabilitySupplement','canadaWorkersBenefit.partner.isEligibleSpouse'].includes(name) ||
      (page === 'benefits' && (name.includes('-') || input.type === 'radio'))) draw(name);
  save();
}

function reflect(cleared: Set<string>) {
  if (!cleared.size) return;
  for (const input of app.querySelectorAll<HTMLInputElement>('input:checked')) {
    const key = input.name.startsWith('slip-') ? page+'.'+input.name.slice(5)+'.confirmed' : input.name.replace(/-\d+$/,'');
    if (cleared.has(key) || cleared.has(input.name)) input.checked = false;
  }
  for (const key of cleared) if (key.endsWith('.claim85')) {
    const portion = document.getElementById(key.replace(/claim85$/, 'portion'));
    if (portion) portion.hidden = true;
  }
  for (const select of app.querySelectorAll('select')) if (cleared.has(select.name)) select.value = '';
}

function settle() {
  if (!s.edit) return;
  const {path} = s.edit;
  reflect(settleEdit(s));
  if (page===assistance) {
    if (path===comparisonIncome) {
      const allocation=document.getElementById('assistance-allocation');
      if (allocation) allocation.replaceChildren(...assistanceAllocation(s));
      else updateAssistanceComparison();
    } else if (path==='partner.netIncome') document.getElementById('assistance-note')?.replaceChildren(...assistanceNote(s));
    else updateAssistanceComparison();
  }
  if (page === foreign) updateForeign(withBlanks(s));
  save();
}

function updateAssistanceComparison() {
  document.getElementById('assistance-comparison')?.replaceChildren(...assistanceComparison(s));
}

async function handle(action: string) {
  settle();
  const [op, arg = '', box = ''] = action.split(':');
  switch (op) {
    case 'add-assistance-slip':
    case 'remove-assistance-slip': {
      if (page!==assistance) return;
      const add=op==='add-assistance-slip';
      const update=()=>{
        changeAssistanceSlip(s,add ? undefined : Number(arg));
        result=undefined;
        save();
        draw(add ? partnerSlips+'.'+((s.draft.counts[partnerSlips] ?? 1)-1)+'.box11' : '');
      };
      if (add) return update();
      return confirmRemoval(app.querySelector('[data-go="'+action+'"]')!,'Remove this partner’s slip?',update);
    }
    case 'add-child':
    case 'remove-child': {
      if (page !== 'dependentChildren' && page !== 'benefits') return;
      const id = page;
      const list = page === 'benefits' ? 'benefits.children' : page;
      const update = () => {
        result = undefined;
        changeChild(s,id,op === 'remove-child' ? Number(arg) : undefined);
        save();
        const count = s.draft.counts[list]!;
        draw(count ? 'nickname.'+(id === 'benefits' ? 'july' : 'child')+(count-1) : 'benefits.hasChildren');
      };
      if (op === 'add-child') update();
      else confirmRemoval(app.querySelector('[data-go="remove-child:'+arg+'"]')!, 'Remove this child from this list only?',update);
      return;
    }
    case 'resume-benefits':
    case 'skip-benefits':
      result = undefined;
      migrating = false;
      const missing = issues(s,'benefits')[0]?.field;
      invalidateAnswers(s,'benefits.skip',true);
      if (op === 'resume-benefits') {
        save();
        return draw();
      }
      if (missing) s.draft.values['benefits.skippedQuestion'] = missing;
      s.draft.values['benefits.skip'] = 'true';
      return advance();
    case 'answer':
      result = undefined;
      migrating = false;
      invalidateAnswers(s,arg,true);
      s.draft.values[arg] = box;
      save();
      return draw(arg);
    case 'add-medical':
      choose(s,'medicalExpenses',true);
      result = undefined;
      return go('pick');
    case '0': return go('home');
    case 'start': started = true; return go(s.place, s.part);
    case 'next': return advance();
    case 'anyway': return advance(true);
    case 'review': return go('review');
    case 'edit': {
      const reason = result?.status === 'unsupported' && result.reasons.find(r => r.box === box);
      edit(arg as Step, box);
      if (reason && byName(box)) showErrors([{ field: box, message: reason.message }]);
      return;
    }
    case 'focus': return focusBox(arg);
    case 'clear-amount':
    case 'unsure': {
      if (page !== foreign || !conditionalMoney(arg)) return;
      const amount = s.draft.values[arg];
      if (op === 'unsure' && amount && amount !== 'unsure') return;
      migrating = false;
      result = undefined;
      const previous = beforeEdit(s);
      invalidateAnswers(s,arg,true,previous);
      if (op === 'unsure' && !amount) s.draft.values[arg] = 'unsure';
      save();
      return draw(op === 'unsure' ? arg : arg.replace(/\.[^.]+$/,'.country'));
    }
    case 'back': {
      if (page === 'home') return;
      const later=afterScope(s);
      if (!editing && later.length && hasFinalChecks(s)) {
        if (page==='scope' && part===parts('scope')-1) return go(later.at(-1)!);
        if (page===later[0]) return go('scope',parts('scope')-2);
        if (page==='review') return go('scope',parts('scope')-1);
      }
      if (part) return go(page, part - 1);
      if (editing) return go('review');
      const prev = order(s)[order(s).indexOf(page)-1];
      return go(prev ?? 'home', prev ? parts(prev)-1 : 0);
    }
    case 'skip':
      result = undefined;
      if (!supported(page)) return;
      delete s.draft.finished[page];
      return go(editing ? 'review' : order(s)[order(s).indexOf(page)+1]!);
    case 'none': {
      const group = checks(s)[part]![Number(arg)]!;
      answerNone(s.draft, group.ids);
      if (group.ids.includes('partnerSocialAssistance')) removeAssistance(s.draft);
      result = undefined;
      save();
      draw('questions.' + group.ids[0]);
      return;
    }
    case 'remove':
    case 'add': {
      if (!isSlip(page) && !isPaper(page) && page !== foreign) return;
      const id = page;
      const count = !isSlip(id) ? prefixes(s.draft,id).length : s.slips[id].length;
      const update = () => {
        migrating = false;
        result = undefined;
        const next = count + (op === 'add' ? 1 : -1);
        if (!next) {
          choose(s,id,false);
          for (const key of Object.keys(s.draft.values)) if (key.startsWith(id + '.')) delete s.draft.values[key];
          delete s.draft.counts[id];
          if (isSlip(id)) s.slips[id] = [];
          return go('pick');
        }
        if (isSlip(id) || isPensionRows(id)) resize(s, next, id, Number(arg));
        save();
        const first = id === foreign ? 'country' : isSlip(id) ? spec(id).common[0] : Object.keys(papers[id].common)[0];
        draw(id + '.' + (next-1) + '.' + first);
      };
      if (op === 'add') return update();
      return confirmRemoval(app.querySelector('[data-go="' + action + '"]')!,
        (id === foreign ? 'Delete pension ' : 'Delete slip ') + (Number(arg)+1) + ' and all its entries?', update);
    }
    case 'clear': {
      if (byName('keep')) return;
      const keep = btn('Keep my answers', 'keep', 'outline');
      keep.name = 'keep';
      const prompt = div('notice screen', p('Remove all your answers and names from this browser, including any saved copy?'), keep, btn('Clear everything', 'erase', 'primary'));
      app.append(prompt);
      return keep.focus();
    }
    case 'keep':
      byName('keep')!.parentElement!.remove();
      return app.querySelector<HTMLButtonElement>('[data-go=clear]')!.focus();
    case 'erase':
      app.inert = true;
      const removed = await store.remove('clear');
      app.inert = false;
      if (!removed) {
        warning = 'This browser could not remove the saved copy. Your answers have not been cleared.';
        return draw();
      }
      return resetReturn();
    case 'print': {
      const full = byName('full')?.checked ?? false;
      document.body.classList.toggle('full', full);
      const closed = app.querySelectorAll<HTMLDetailsElement>('.workings details:not([open])');
      if (full) closed.forEach(d => d.open = true);
      window.print();
      closed.forEach(d => d.open = false);
    }
  }
}

document.addEventListener('click', e => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button[data-go]');
  if (button) handle(button.dataset.go!);
});
app.addEventListener('focusout', e => {
  if (e.target instanceof HTMLInputElement && s.edit?.path === e.target.name) settle();
});
app.addEventListener('submit', e => { e.preventDefault(); advance(); });
app.addEventListener('input', e => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) change(e.target);
});
window.addEventListener('popstate', e => {
  settle();
  const target = e.state;
  if (!target || target.generation !== generation) return go('home', 0, '', false);
  editing = target.editing;
  go(target.page, target.part, '', false);
});
history.replaceState({ page, part, editing, generation }, '');
draw();
