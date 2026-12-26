'use strict';
// This is a local draft of the screen state, never an engine input.
const draftKey = 'brighttax.2025.draft';
const draftVersion = 3;
let saveHere = true,
  draftWarning = '',
  saved = false,
  progress = {},
  suggestions = [];
function readDraft() {
  try {
    const raw = localStorage.getItem(draftKey);
    saved = !!raw;
    if (!raw) return false;
    const draft = JSON.parse(raw);
    const record = (obj, check) =>
      obj &&
      obj.constructor === Object &&
      Object.entries(obj).every(([key, v]) => /^[a-zA-Z0-9_.-]+$/.test(key) && !key.includes('__') && check(v));
    const number = (n) => Number.isSafeInteger(n) && n >= 0 && n < 10000;
    const text = (t) => typeof t === 'string';
    if (
      draft.version !== draftVersion ||
      !record(draft.values, text) ||
      !record(draft.displayNames, text) ||
      !record(draft.counts, number) ||
      !record(draft.childrenShown, number) ||
      !record(draft.progress, (v) => ['Done', 'In progress'].includes(v)) ||
      ![draft.selected, draft.suggestions].every(
        (list) => Array.isArray(list) && list.every((id) => entries.includes(id)),
      ) ||
      typeof draft.editing !== 'boolean' ||
      !number(draft.currentPart) ||
      !['about', 'year', 'pick', ...draft.selected, 'scope', 'review'].includes(draft.page)
    )
      throw new Error('old draft');
    ({ values, displayNames, counts, childrenShown, progress, suggestions, page, currentPart, editing } = draft);
    selected = new Set(draft.selected);
    saveHere = true;
    return true;
  } catch (error) {
    draftWarning = saved
      ? 'This saved copy does not fit this version. Clear it to start again.'
      : 'Saving is unavailable in this browser. Keep this tab open.';
    saveHere = false;
    return false;
  }
}
function storeDraft() {
  if (sample || !saveHere || ['0', 'samples', 'result', 'nextSteps'].includes(page)) return;
  try {
    localStorage.setItem(
      draftKey,
      JSON.stringify({
        version: draftVersion,
        values,
        displayNames,
        counts,
        childrenShown,
        progress,
        suggestions,
        selected: [...selected],
        page,
        currentPart,
        editing,
      }),
    );
    saved = true;
    draftWarning = '';
  } catch {
    saveHere = false;
    draftWarning = 'Your answers could not be saved. Keep this tab open.';
    draw();
  }
}
function forgetDraft() {
  try {
    localStorage.removeItem(draftKey);
    saved = false;
    draftWarning = '';
    return true;
  } catch {
    draftWarning = 'This browser could not remove saved answers. Clear its site data before leaving.';
    draw();
    return false;
  }
}
function clearPrompt() {
  return `<div class="screen clear">${draftWarning ? '<p role="alert">' + draftWarning + '</p>' : ''}
    ${btn('Clear my answers', 'clear')}
    <div class="notice" hidden><p>Remove all your answers and names from this browser, including any saved copy?</p>
    ${btn('Keep my answers', 'keep', 'outline')} ${btn('Clear everything', 'erase', 'primary')}</div></div>`;
}
function saveOption() {
  return sample
    ? '<p>Sample names and answers are invented. Samples are never saved.</p>'
    : '<div class="notice">' +
        tick('saveHere', 'Save my answers on this device', 'save', saveHere) +
        '<small>Untick this on a shared computer. This browser keeps your names and answers when you leave. Unticking removes the saved copy.</small></div>';
}

// Each one-tap answer proposes a section, never an amount or an eligibility answer.
const yearPages = [
  [
    'Work and income',
    {
      t4Slips: 'Have a job?',
      otherEmploymentIncome: 'Get tips or occasional pay?',
      otherDues: 'Pay union or professional dues outside a T4?',
      selfEmployment: 'Run your own business?',
      farming: 'Farm crops or raise livestock?',
      rentalIncome: 'Rent out or sell a rental property?',
      t5013Slips: 'Receive a partnership slip (T5013)?',
      t5Slips: 'Earn interest or dividends on savings or investments?',
      t4aSlips: 'Receive a pension from work?',
      foreignPensions: 'Receive a foreign pension or U.S. Social Security?',
      t4aP: 'Get CPP benefits?',
      t4aOas: 'Get Old Age Security?',
      t4eSlips: 'Get employment insurance?',
    },
    ['Work', 'Savings and investments', 'Business and rental', 'Government benefits'],
  ],
  [
    'Sales, family and expenses',
    {
      homeBuyers: 'Buy your first home?',
      homeSales: 'Sell a home, cottage or land?',
      farmLandSales: 'Sell farm land?',
      capitalGains: 'Sell shares or other investments?',
      businessCca: 'Sell business equipment?',
      farmCca: 'Sell farm machinery or a farm building with land?',
      tuition: 'Go to college or university?',
      studentLoanInterest: 'Pay interest on a student loan?',
      childCare: 'Pay for child care?',
      medicalExpenses: 'Pay for medical care?',
      disabilityAmount: 'Claim the disability tax credit for yourself?',
      supportPayments: 'Pay or receive support?',
      donations: 'Give to charity?',
      movingExpenses: 'Move for work?',
      benefits: 'Check child or groceries benefits?',
    },
    ['Family', 'Health', 'Home', 'School', 'Giving', 'Past years'],
  ],
];
const partnerTopics = ['partner', 'partnerTransfers', 'pensionSplit', 'spousalPlan'];
const canChoose = (id) => couple() || !partnerTopics.includes(id);
const slipTitle = (id) =>
  titles[id].replace(/^(T\S+) · (.+)$/, '$2 · $1').replace('Sole owner', 'Self-employment');
const savingsAccounts = { rrsp: 'RRSP', fhsa: 'FHSA' };
const yearKeys = [
  ...Object.keys(savingsAccounts),
  ...yearPages.flatMap(([, questions]) => Object.keys(questions)),
];
function yearPage() {
  const ask = (id, label) => tick('year-' + id, label, 'year', selected.has(id));
  const greeting = fullName() ? 'Hi, ' + escapeText(person('first') || person('last')) + '! ' : '';
  const accounts =
    '<fieldset><legend>Put money into an RRSP or first home savings account (FHSA)?</legend>' +
    Object.entries(savingsAccounts)
      .map(([id, label]) => ask(id, label))
      .join('') +
    '</fieldset>';
  return (
    heading('Your year') +
    coverageNotice() +
    yearPages
      .map(([title, questions, categories], i) => {
        const more = categories
          .map((group) => {
            const options = Object.keys(groups[group]).filter(
              (id) => canChoose(id) && !yearKeys.includes(id) && !['partner', 'dependentChildren'].includes(id),
            );
            return options.length ? detail(group, options.map((id) => ask(id, slipTitle(id))).join('')) : '';
          })
          .join('');
        return panel(
          title,
          (i === 0
            ? '<p class="lead">' +
              greeting +
              'In 2025, did you do any of these? Tick all that apply. You can adjust the list next.</p>'
            : accounts) +
            Object.entries(questions)
              .map(([id, label]) => ask(id, label))
              .join('') +
            detail(
              'More ' + (i ? 'claims and past years' : 'income and benefits'),
              more +
                Object.entries(topics)
                  .filter(([key]) => ['extraTax', 'extraClaims'].includes(key) === !!i)
                  .map(([key, label]) => tick(key, label, 'topic'))
                  .join(''),
            ) +
            (!i ? '<p>Only rent out farm land? Choose rental property.</p>' : ''),
        );
      })
      .join('')
  );
}
function orderedTopics() {
  const sales = ['capitalGains', 'homeSales', 'businessCca', 'farmCca', 'farmLandSales'];
  const order = [
    ...Object.keys(groups.Work),
    ...Object.keys(groups['Savings and investments']),
    ...Object.keys(groups['Government benefits']).filter((id) => id !== 'benefits'),
    ...Object.keys(groups['Business and rental']),
  ].filter((id) => !sales.includes(id));
  return [...new Set([...order, ...sales, ...Object.keys(groups.Family), 'benefits', ...entries])].filter((id) =>
    selected.has(id),
  );
}
function locked(id) {
  return (
    (id === 'farmLandSales' && soldBuildings().length > 0) ||
    id === 'partner' ||
    (id === 'farming' && selected.has('farmCca')) ||
    (id === 'selfEmployment' && (selected.has('businessVehicle') || selected.has('businessCca'))) ||
    (id === 't4aSlips' && selected.has('scholarships'))
  );
}
function proposed(id, checked) {
  const next = new Set(selected);
  if (checked) next.add(id);
  else next.delete(id);
  if (checked && ['farming', 'farmCca'].includes(id))
    for (const key of ['selfEmployment', 'businessCca', 'businessVehicle']) next.delete(key);
  if (checked && ['selfEmployment', 'businessCca', 'businessVehicle'].includes(id))
    for (const key of ['farming', 'farmCca']) next.delete(key);
  if (next.has('farmCca')) {
    next.add('farming');
    if (farmRows().some((at) => buildingClass(at) && salesIn(at).length)) next.add('farmLandSales');
  }
  if (next.has('businessVehicle') || next.has('businessCca')) next.add('selfEmployment');
  if (next.has('scholarships')) next.add('t4aSlips');
  return next;
}
let pendingChange;
function changeSelection(next, control, apply) {
  const removed = [...selected].filter((id) => !next.has(id));
  const needsPrompt =
    removed.some((id) => progress[id] || Object.keys(values).some((k) => k === id || k.startsWith(id + '.'))) ||
    (removed.length && [...next].some((id) => !selected.has(id)));
  const accept = () => {
    selected = next;
    for (const id of removed) delete progress[id];
    delete values.pickedAll;
    const all = document.getElementById('pickedAll');
    if (all) all.checked = false;
    apply();
  };
  if (!needsPrompt) return accept();
  pendingChange = { accept, control };
  const prompt = document.createElement('div');
  prompt.className = 'notice';
  prompt.id = 'change-selection';
  prompt.innerHTML =
    '<p>Leave out ' +
    removed.map(slipTitle).join(', ') +
    '? Your entries will stay here if you add it back.</p>' +
    btn('Keep my selection', 'cancelChange', 'outline') +
    btn('Leave out', 'acceptChange', 'primary');
  control.closest('.control,label,.field').after(prompt);
  for (const el of app.querySelectorAll('form input,form select,form button'))
    if (!prompt.contains(el) && !el.disabled) {
      el.dataset.locked = '';
      el.disabled = true;
    }
  prompt.querySelector('button').focus();
}
function chooseTopic(control) {
  const id = control.id.replace(/^(year-|suggest-)/, '');
  const next = proposed(id, control.checked);
  control.checked = selected.has(id);
  changeSelection(next, control, () => {
    if (page === 'year') suggestions = [...selected];
    if (id === 'dependentChildren') values.childrenAtHome = String(selected.has(id));
    if (page === 'pick') updatePicker();
    else refreshChoices();
  });
}
function refreshChoices() {
  if (page === 'pick') {
    const list = app.querySelector('#suggestions');
    const ids = [...new Set([...suggestions, ...selected])].filter(canChoose);
    const html = ids.map((id) => tick('suggest-' + id, slipTitle(id), 'suggest', selected.has(id))).join('');
    if (list.dataset.items !== ids.join(',')) {
      list.dataset.items = ids.join(',');
      list.innerHTML = html || '<p>No slips selected. Add anything you missed below.</p>';
    }
  }
  for (const el of app.querySelectorAll('[data-kind=pick],[data-kind=year],[data-kind=suggest]')) {
    const id = el.id.replace(/^(year-|suggest-)/, '');
    el.checked = selected.has(id);
    el.disabled = locked(id);
  }
}

function statusLabel(id) {
  if (!selected.has(id)) return stepLabel(id);
  return '<div>' + stepLabel(id) + '<small class="status">' + (progress[id] || 'Not started') + '</small></div>';
}
function unfinished() {
  const todo = orderedTopics().filter((id) => progress[id] !== 'Done');
  if (values.pickedAll !== 'true') todo.unshift('pick');
  if (progress.year !== 'Done') todo.unshift('year');
  if (progress.about !== 'Done') todo.unshift('about');
  if (visibleGroups().some(({ ids }) => ids.some((id) => !values['scope.' + id])) || progress.scope !== 'Done')
    todo.push('scope');
  return todo;
}
function outstanding() {
  const todo = unfinished();
  if (!todo.length) return '';
  return (
    '<div class="notice"><h2>Still to finish</h2><p>Finish these before seeing an estimate. We won’t count a missing entry as zero.</p>' +
    todo.map((id) => btn(stepLabel(id), 'edit:' + id)).join(' ') +
    '</div>'
  );
}
function nextSteps() {
  return (
    heading('What to do next', 'BrightTax cannot file your return.') +
    '<h2>File your own return</h2><p>Use CRA-certified tax software or a paper return. Use the printed lines as a guide, check them against your slips and receipts, and replace any sample amounts with your own.</p>' +
    '<h2>2025 deadlines</h2><p>Most people had to file and pay by <b>April 30, 2026</b>.</p>' +
    '<p>If you or your spouse or common-law partner ran a business, the usual filing deadline was <b>June 15, 2026</b>. It was April 30 if business expenses related mostly to a tax shelter investment. Payment was still due April 30.</p>' +
    '<p><a href="https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals/filing-dates-tax-return.html" rel="noreferrer" target="_blank">CRA · Filing and payment dates for 2025 (opens a new tab)</a></p>'
  );
}

function coverageNotice() {
  const names = Object.values(preview.noScreenYet);
  return names.length
    ? '<div class="notice"><b>Not covered yet</b><ul>' +
        names.map((name) => '<li>' + escapeText(name) + '</li>').join('') +
        '</ul><p>If any apply, this preview cannot estimate your return.</p></div>'
    : '';
}
