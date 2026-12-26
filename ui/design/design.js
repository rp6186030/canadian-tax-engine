'use strict';
const app = document.querySelector('main');
const months = 'January February March April May June July August September October November December'.split(' ');
const boxes = {
  box31: 'Board and lodging',
  box32: 'Travel in a prescribed zone',
  box33: 'Medical travel',
  box14: 'Employment income',
  box39: 'Stock option deduction',
  box41: 'Stock option deduction',
  box42: 'Commissions',
  box43: 'Canadian Forces and police deduction',
  box77: 'Workers’ compensation repaid',
  box87: 'Volunteer pay',
  box91: 'Stock option deduction',
  box92: 'Stock option deduction',
  box16: 'CPP contributions',
  box16A: 'Second CPP contributions',
  box18: 'EI premiums',
  box20: 'Pension plan contributions',
  box22: 'Income tax deducted',
  box24: 'EI insurable earnings',
  box26: 'CPP/QPP pensionable earnings',
  box44: 'Union dues',
  box52: 'Pension adjustment',
  box55: 'PPIP premiums',
};
const escapeText = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');
const btn = (label, action, style = 'link') =>
  `<button type="button" class="${style}" data-go="${action}">${label}</button>`;
const heading = (title, lead = '') =>
  `<h1 tabindex="-1">${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}`;
const row = (label, value) => `<div class="row"><span>${label}</span><strong>${value}</strong></div>`;
function start() {
  return `<section class="hero"><div><div class="kicker">Personal tax estimate</div>
 ${heading('Will you get money back or owe?', 'See a sample refund or balance owing, follow the math line by line and check what you might have missed.')}
 <div class="actions">${saved && draftWarning ? btn('Start again', 'clear', 'primary') : btn(saved ? 'Resume my answers →' : 'Get started &nbsp; →', 1, 'primary')}${btn('View samples', 'samples')}</div></div>
 <img src="desk.svg" alt=""></section>
 ${coverageNotice()}<div class="intro"><section><h2>What works today?</h2><p>Estimates are available today for people who lived in Saskatchewan all year. Other provinces and territories will come later. Choose the slips and claims you have, from employment and retirement to family benefits, business and rental income.</p>
 <details><summary>What’s outside this estimate?</summary><p>The preview covers 2025 for people who also lived in Saskatchewan on December 31, 2024. Some situations need a separate review.</p></details></section>
 <section><h2>What to have ready</h2><ul><li>Your 2025 slips and receipts</li><li>Your partner’s return, if applicable</li><li>Your 2024 notice of assessment for RRSP details</li></ul></section></div>
 <p class="notice"><b>Design preview.</b> Use made-up entries. This preview shows fixed examples only. It cannot calculate or file a return.</p>`;
}
const forms = {
  T1: 'Personal tax return',
  SK428: 'Saskatchewan tax',
  S7: 'RRSP contributions',
  S8: 'CPP contributions',
  T2204: 'EI overpayment',
  '5000-D1': 'Federal worksheet',
};
const labels = {
  10100: 'Employment income',
  15000: 'Total income',
  20800: 'RRSP deduction',
  22215: 'Enhanced CPP deduction',
  23600: 'Net income',
  26000: 'Taxable income',
  30000: 'Basic personal amount',
  42000: 'Federal tax',
  42100: 'CPP contributions on self-employment',
  42800: 'Saskatchewan tax',
  43500: 'Total payable',
  43700: 'Income tax deducted',
  44800: 'CPP overpayment',
  45000: 'EI overpayment',
  48200: 'Total credits',
  167: 'Refund or balance owing',
  48400: 'Refund',
  48500: 'Balance owing',
};
const dollars = (s) => '$' + s.replace(/\B(?=(\d{3})+\.)/g, ',');
// All jurisdictions stay visible on the residence screen.
const provinces = [
  'Alberta',
  'British Columbia',
  'Manitoba',
  'New Brunswick',
  'Newfoundland and Labrador',
  'Northwest Territories',
  'Nova Scotia',
  'Nunavut',
  'Ontario',
  'Prince Edward Island',
  'Quebec',
  'Saskatchewan',
  'Yukon',
];

const { topics, sections, titles, groups, fields, prompts, checks, examples, excluded, stops, info } = preview;
const entries = Object.keys(titles).slice(1);
const lastYear = 'livedOutsideSaskatchewanAtEndOf2024';
let page = '0',
  sample,
  values,
  selected,
  counts,
  childrenShown,
  errors = {},
  stop = '',
  editing = false;
// Screen labels only. Never mix these into the answers or the generated fixtures.
let displayNames = {};
const sampleNames = {
  '04-middle': { first: 'Priya', last: 'Shah' },
  'benefits/03-couple-three-children': {
    first: 'Maya',
    last: 'Reed',
    partner: 'Alex',
    child0: 'Sam',
    child1: 'Jo',
    child2: 'Robin',
  },
  'pension-split/01-age-70-maximum': { first: 'Louise', last: 'Roy', partner: 'René' },
  'co-owned-rental/02-spouse-half-own-interest': { first: 'Lee', last: 'Park', partner: 'Jamie' },
};
const person = (key) => displayNames[key]?.trim() || '';
const fullName = () => [person('first'), person('last')].filter(Boolean).join(' ');
function nameField(key, label) {
  return `<div class="control"><div class="field"><label for="person-${key}"><b>${label}</b> (optional)</label>
    <span class="input"><input id="person-${key}" data-person="${key}" type="text" autocomplete="off" spellcheck="false" autocapitalize="words" aria-describedby="privacy-${key}" value="${escapeText(displayNames[key])}"></span>
    <small id="privacy-${key}">Used only to label your estimate. It stays on this device.</small></div></div>`;
}
function caption(key, fallback) {
  const text = key === 'estimate' ? estimateLabel() : person(key) || fallback;
  return `<span data-caption="${key}" data-fallback="${fallback}">${escapeText(text)}</span>`;
}
const estimateLabel = () => (fullName() ? fullName() + '’s 2025 estimate' : '2025 estimate');
const childLabel = (i) => person('child' + i) || 'Child ' + (Number(i) + 1);
function stepLabel(id) {
  if (id === 'partner') return caption('partner', steps[id]);
  if (id === 'partnerTransfers') return 'Transfers from ' + caption('partner', 'your partner');
  return steps[id];
}
function updateName(key, value) {
  displayNames[key] = value;
  for (const el of app.querySelectorAll('[data-caption]')) {
    const id = el.dataset.caption;
    el.textContent = id === 'estimate' ? estimateLabel() : person(id) || el.dataset.fallback;
  }
  if (page === 'benefits') showPart(currentPart);
}
function reset(index) {
  seenAnswers.clear();
  progress = {};
  pendingChange = undefined;
  suggestions = [];
  sample = examples[index];
  displayNames = sample ? { ...(sampleNames[sample.path] ?? { first: 'Jordan', last: 'Chen' }) } : {};
  values = {};
  selected = new Set();
  counts = {};
  childrenShown = {};
  editing = false;
  function fill(path, value) {
    if (value == null) return;
    if (Array.isArray(value)) counts[path] = value.length;
    if (typeof value === 'object')
      for (const [key, v] of Object.entries(value)) fill(path ? path + '.' + key : key, v);
    else values[path] = String(value);
  }
  if (!sample) return;
  fill('', {
    province: 'Saskatchewan',
    residentOfSaskatchewanAllYear: true,
    maritalStatus: 'single',
    statusChangedIn2025: false,
    hasDependants: false,
    [lastYear]: false,
    ...sample.input,
  });
  if (sample.path.startsWith('farm-building/')) values['farmCca.specialAcquisition'] = 'false';
  if (sample.input.capitalGainsDeduction)
    values['capitalGainsDeduction.history'] = sample.input.capitalGainsDeduction.history ? 'yes' : 'no';
  sample.input.foreignPensions?.forEach((p, i) => {
    for (const k of ['longTerm', 'sourceExempt'])
      if (k in p) values['foreignPensions.' + i + '.' + k] = p[k] === null ? 'unsure' : p[k] ? 'yes' : 'no';
  });
  sample.input.homeSales?.forEach(
    (sale, i) => (values['transfer.homeSales.' + i] = String(!!sale.spouseTransfer)),
  );
  for (const id of entries) if (sample.input[id] && counts[id] !== 0) selected.add(id);
  values.childrenAtHome = String(selected.has('dependentChildren'));
  suggestions = [...selected];
  sample.input.t4Slips?.forEach((_, i) => (values['t4Slips.' + i + '.hasOtherBoxesOrCodes'] = 'false'));
}
const couple = () => ['married', 'commonLaw'].includes(values.maritalStatus);
const steps = {
  ...titles,
  year: 'Your year',
  pick: 'Your slips',
  scope: 'Last checks',
  review: 'Review',
  result: 'Your estimate',
  nextSteps: 'What to do next',
  samples: 'Fixed examples',
};
const route = () => ['about', 'year', 'pick', ...orderedTopics(), 'scope', 'review', 'result', 'nextSteps'];
const names = {
  socialSecurity: 'Social security',
  investmentLand: 'Investment land',
  personalLand: 'Personal land',
  home: 'Home or cottage',
  death: 'When my partner died',
  living: 'While my partner was alive',
  programPayments: 'Program payments',
  standard: 'Standard amount',
  benefit: 'Taxable travel benefit',
  true: 'Yes',
  false: 'No',
  commonLaw: 'Common-law',
  cppQpp: 'CPP/QPP',
  ei: 'EI',
  ppip: 'PPIP',
  cca: 'Depreciation (CCA)',
  ccb: 'Canada child benefit',
  cgeb: 'Canada Groceries and Essentials Benefit',
  box10: 'Box 10',
  contributionsMar4ToDec31of2025: 'March 4 to December 31, 2025',
  contributionsJan1ToMar2of2026: 'January 1 to March 2, 2026',
  amountToDeduct: 'Amount to deduct (optional)',
  openingUcc: 'Opening UCC',
  childAmount: 'Saskatchewan child amount',
  goodsSold: 'Cost of goods sold',
  homeOffice: 'Work space in your home',
  grossRents: 'Total rent before expenses',
  interestAndBankCharges: 'Interest and bank charges',
  taxesLicencesMemberships: 'Business taxes, licences and memberships',
  management: 'Management and administration fees',
  office: 'Office expenses',
  supplies: 'Office stationery and supplies',
  meals: 'Meals and entertainment',
  salaries: 'Salaries, wages and benefits',
  repairs: 'Repairs and maintenance',
  professionalFees: 'Legal, accounting and other professional fees',
  delivery: 'Delivery and freight',
  propertyTaxes: 'Property taxes',
  badDebts: 'Bad debts',
  sales: 'Sales, fees or commissions',
  costBeforeTax: 'Purchase price before sales tax',
  passenger: 'Passenger vehicle',
  daysLeased: 'Total days leased',
  listPrice: 'Manufacturer’s list price',
  personalPart: 'Personal share of expenses',
  carriedForward: 'Unused costs from last year',
  10.1: '10.1',
  businessKm: 'Business kilometres',
  totalKm: 'Total kilometres',
  workKm: 'Kilometres for work',
};
const pretty = (s) =>
  names[s] ||
  String(s)
    .replace(/([a-z])([A-Z0-9])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/\b(Cpp|Hbp|Llp|Rrsp|Ei|Gst|Hst|Km)\b/g, (m) => (m === 'Km' ? 'km' : m.toUpperCase()));
const detail = (label, body, open = false) =>
  `<details ${open ? 'open' : ''}><summary>${label}</summary>${body}</details>`;
const tick = (path, label, kind = 'answer', checked = values[path] === 'true') =>
  `<label class="check"><input type="checkbox" data-kind="${kind}" id="${escapeText(path)}" ${checked ? 'checked' : ''}>${label}</label>`;
// Keep the actual sentences (including decimal amounts and abbreviations) intact.
const sentences = new Intl.Segmenter('en-CA', { granularity: 'sentence' });
function points(text) {
  return text
    .split('\n')
    .flatMap((line) =>
      line.length < 170 ? [line] : [...sentences.segment(line)].map((part) => part.segment.trim()),
    );
}
function guidance(path, items) {
  return items.length
    ? '<div class="conditions">' +
        items.map((item) => '<p>' + escapeText(item.replace(/^\s*-\s*/, '')) + '</p>').join('') +
        '</div>'
    : '';
}
function wording(path, text) {
  if (!text) return '';
  const [lead, ...items] = points(text);
  return `<div class="guidance"><b>${escapeText(lead)}</b>${guidance(path, items)}</div>`;
}
function field(path, label, type, text = '') {
  const v = values[path] ?? '',
    err = errors[path];
  const attr = `name="${path}" id="${path}" ${err ? 'aria-invalid="true" aria-describedby="err-' + path + '"' : ''}`;
  const short = ['farmCca', 'farmLandSales', 'foreignPensions', 't5013Slips'].includes(page);
  const [lead, ...items] = short
    ? [...sentences.segment((text || label).split('\n')[0])]
        .map((s) => s.segment.trim())
        .concat((text || label).split('\n').slice(1))
    : points(text || label);
  const title = escapeText(lead);
  const notes = guidance(path, items);
  const help =
    (short ||
      [
        'farming',
        'about',
        'scope',
        'dependentChildren',
        'partner',
        't4Slips',
        't4aSlips',
        't5Slips',
        'pensionSplit',
      ].includes(page) ||
      page === 'homeSales' ||
      path === 'scope.minimumTaxExceptions') &&
    items.length > (page === 't4Slips' ? 0 : 1) &&
    (Array.isArray(type) || type === 'boolean')
      ? detail('Read the details', notes)
      : notes;
  const choice = type === 'boolean' || Array.isArray(type);
  const plan = choice && confirmationByText.get(text);
  if (plan) return confirmationControl(path, plan, type);
  const control =
    type === 'boolean'
      ? `<fieldset><legend>${title}</legend>${help}${['true', 'false'].map((a) => `<label class="choice"><input type="radio" ${attr.replace('id="' + path + '"', 'id="' + path + a + '"')} value="${a}" ${v === a ? 'checked' : ''}>${names[a]}</label>`).join('')}</fieldset>`
      : `<div class="field"><label for="${path}"><b>${title}</b></label>${choice ? help : ''}${
          Array.isArray(type)
            ? `<select ${attr}><option value="">Choose…</option>${type.map((x) => `<option value="${x}" ${String(x) === v ? 'selected' : ''}>${path === 'birthMonth' ? months[x - 1] : escapeText(pretty(x))}</option>`).join('')}</select>`
            : `<span class="input">${type === 'money' ? '$' : ''}<input ${attr} inputmode="${type === 'string' ? 'text' : type === 'number' ? 'numeric' : 'decimal'}" value="${escapeText(v)}">${type === 'percent' ? '%' : ''}</span>`
        }</div>`;
  return `<div class="control">${control}${!choice && help ? detail(type === 'money' ? 'How to find this amount' : 'Entry instructions', help) : ''}${err ? `<span class="error" id="err-${path}">${err}</span>` : ''}</div>`;
}
function about() {
  const ask = (k) => field(k, k, fields[k], prompts.about['PARTNER_QUESTIONS.' + k]);
  const intro =
    heading('About you', 'Start with your situation in 2025.') +
    `<div class="grid">${nameField('first', 'First name')}${nameField('last', 'Last name')}</div>
    <p>You don't need your SIN here. You'll use it when you file.</p>` +
    saveOption() +
    field('province', 'Where did you live on December 31, 2025?', provinces) +
    '<small>Only Saskatchewan is available today.</small>';
  if (!values.province) return intro;
  if (values.province !== 'Saskatchewan')
    return intro + '<p role="alert">' + escapeText(stops.RESIDENCY_REASON) + '</p>';
  return (
    intro +
    `<div class="grid">${field('birthYear', 'Birth year', 'number')}${field(
      'birthMonth',
      'Birth month',
      months.map((_, i) => i + 1),
    )}</div>` +
    field('residentOfSaskatchewanAllYear', 'Did you live there all year?', 'boolean') +
    field(lastYear, '', 'boolean', checks[lastYear].ask) +
    ask('maritalStatus') +
    '<small>We show one person’s estimate at a time. For a couple, make a separate estimate for each person.</small>' +
    ask('statusChangedIn2025') +
    field('childrenAtHome', 'Do you have dependent children?', 'boolean') +
    ask('hasDependants')
  );
}
function picker() {
  return (
    heading('Your slips', 'Keep only the slips and situations you have. Untick anything that does not apply.') +
    '<div id="suggestions"></div><details><summary>Add something else</summary>' +
    `<label class="field"><b>Find a slip or claim</b><input type="search" placeholder="Try T4, tuition or rent"></label><p role="status" id="picked"></p><div id="list">` +
    Object.entries(groups)
      .map(([group, items]) =>
        detail(
          group,
          Object.entries(items)
            .filter(
              ([id]) => couple() || !['partner', 'partnerTransfers', 'pensionSplit', 'spousalPlan'].includes(id),
            )
            .map(
              ([id, title]) =>
                `<div class="item">${tick(id, slipTitle(id), 'pick', selected.has(id))}${id === 'farming' ? '<small>' + escapeText(prompts.farming.farmIncomeHelp.split('\n')[0]) + '</small>' : id === 'disabilitySupports' ? '<small>' + escapeText(prompts.disabilitySupports['DISABILITY_SUPPORTS_QUESTIONS.paid'].split('\n')[3].slice(2)) + '</small>' : ''}</div>`,
            )
            .join(''),
          false,
        ),
      )
      .join('') +
    '</div>' +
    detail(
      'Other income, claims and special taxes',
      '<p>These topics add questions to check whether we can give an estimate.</p>' +
        Object.entries(topics)
          .map(([key, title]) => tick(key, title, 'topic'))
          .join(''),
      Object.keys(topics).some((k) => values[k] === 'true'),
    ) +
    '</details><div class="notice">' +
    tick('pickedAll', 'I’ve selected all my slips and situations, including any I’m unsure about.') +
    '</div>'
  );
}
function updatePicker() {
  const search = app.querySelector('[type=search]').value.toLowerCase();
  for (const group of app.querySelectorAll('#list details')) {
    for (const item of group.querySelectorAll('.item')) {
      const id = item.querySelector('input').id;
      item.hidden = !(item.textContent + ' ' + id + ' ' + group.firstElementChild.textContent)
        .toLowerCase()
        .includes(search);
    }
    group.hidden = !group.querySelector('.item:not([hidden])');
    if (search && !group.hidden) group.open = true;
  }
  refreshChoices();
  document.querySelector('#picked').textContent = app.querySelector('#list details:not([hidden])')
    ? selected.size +
      ' selected' +
      (selected.size ? ' · ' + [...selected].map((id) => titles[id]).join(' · ') : '')
    : 'No matches. Try another search.';
}
const aliases = {
  hasOtherBoxesOrCodes: /OTHER_BOX_QUESTION$/,
  hasOtherAmounts: /OTHER_AMOUNTS$/,
  hasOtherBoxes: /OTHER_BOXES$/,
  hasStoppingBoxes: /STOPPING_BOXES_QUESTION$/,
  box11NeedsReview: /BOX11_QUESTION$/,
  box018Plan: /BOX018_QUESTION$/,
  treatyExempt: /TREATY_EXEMPT_QUESTION$/,
  meetsConditions:
    /(_CONDITIONS(_QUESTION)?|\.meetsConditions|^TIPS_CONDITIONS_QUESTION|^INVESTMENT_EXPENSES_QUESTION|^CAPITAL_GAINS_QUESTION|^MOVING_QUESTION|^EMPLOYMENT_EXPENSES_QUESTION|^supportConditionsQuestion)$/,
  meetsFederalConditions: /FEDERAL_CONDITIONS_QUESTION/,
  meetsSaskatchewanConditions: /SK_CONDITIONS_QUESTION/,
  hasEligibleDependant: /CWB_DEPENDANT_QUESTION/,
  receivedExemptPay: /EXEMPT_PAY_QUESTION/,
  finalizedIn2025: /ADOPTION_CONDITIONS_QUESTION/,
  wageLossPlanIncome: /WAGE_LOSS_QUESTION/,
  attendantOrFacilityCare: /MEDICAL_CARE_QUESTION/,
  soldOldHomeBecauseOfMove: /MOVING_SALE_QUESTION/,
  allFamilyMembers65OrOlder: /SENIOR_QUESTION/,
  pensionFromSpouseDeath: /SPOUSE_DEATH_QUESTION/,
  studentLoanInterest: /INTEREST_QUESTION/,
  taxInstalments: /INSTALMENTS_QUESTION/,
  expenses: /_EXPENSES_QUESTION$/,
  reimbursed: /REIMBURSED_QUESTION$/,
  claimedByOthers: /OTHERS_QUESTION$/,
  claimedByOtherParent: /OTHER_PARENT_QUESTION$/,
  amount: /DUES_AMOUNT_QUESTION$/,
  federal: /FEDERAL_AMOUNT_QUESTION$/,
  saskatchewan: /SK_AMOUNT_QUESTION$/,
  foreignIncomeConditions: /FOREIGN_INCOME_QUESTION$/,
  foreignTaxConditions: /FOREIGN_TAX_QUESTION$/,
  t3Conditions: /t3ConditionsQuestion/,
};
function promptFor(path) {
  const k = path.split('.').at(-1),
    set = prompts[page] || {};
  if (k === 'joint') return;
  if (page === 'childCare' && k === 'study') return set['CHILD_CARE_QUESTIONS.program'];
  if (k === 'meetsConditions' && sample) {
    const name = page === 'rentalIncome' && path.includes('.cca.') ? 'rentalCca' : page;
    const fixed =
      set[name + 'ConditionsQuestion.' + examples.indexOf(sample) + '.example'] ||
      set[name + 'ConditionsQuestion.example'];
    if (fixed && !['rentalIncome', 'selfEmployment'].includes(name) && !values[page + '.earlierOnly'])
      return fixed;
  }
  if (page === 'rentalIncome' && k === 'meetsConditions') {
    const prefix = path.slice(0, -k.length);
    if (path.includes('.cca.')) {
      const shared = Object.keys(values).some(
        (id) =>
          id.startsWith('rentalIncome.') &&
          id.endsWith('.ownershipPercent') &&
          entered(id) &&
          Number(values[id]) < 100,
      );
      const sold = Object.keys(counts).some(
        (id) => id.startsWith('rentalIncome.cca.') && id.endsWith('.dispositions') && counts[id],
      );
      return set['rentalCcaConditionsQuestion.' + shared + '.' + sold];
    }
    if (sharedRental(prefix))
      return set['rentalConditionsQuestion.shared' + (entered(prefix + 'coOwnerExpenses') ? 1 : 0)];
    return set.rentalConditionsQuestion;
  }
  if (k === 'meetsConditions' && page === 'selfEmployment' && values[page + '.earlierOnly'] === 'true')
    return set[
      'lateT4aConditionsQuestion.' + (values['selfEmployment.kind'] === 'commission' ? 'commission' : 'business')
    ];
  if (k === 'method' && page === 'employmentExpenses') return set.EXPENSE_METHOD_QUESTION;
  if (k === 'includeExemptIncome') return set.CWB_EXEMPT_QUESTION;
  if (k === 'fund2') return set.agriInvestQuestion;
  if (k === 'spousal' || (page === 't4rifSlips' && k === 'box24'))
    return prompts.spousalPlan['SPOUSAL_PLAN_QUESTIONS.' + k];
  if (k === 'commissionMethod') return set.commissionMethodQuestion;
  if (k === 't4aReportedEarlier')
    return values['selfEmployment.kind'] === 'commission' ? set.commissionEarlier : set.t4aReportedEarlierQuestion;
  if (k === 'minimumTaxCarryingCharges') return set.minimumTaxCarryingCharges;
  if (k === 'meetsConditions' && page === 'wageLossReplacement') return set.WAGE_LOSS_QUESTION;
  if (k === 'meetsConditions' && page === 'rdspRepayment') return set.RDSP_REPAYMENT;
  if (k === 'meetsConditions' && ['farmCca', 'businessCca'].includes(page)) {
    const sold = Object.keys(counts).some(
      (key) => key.startsWith(page + '.classes.') && key.endsWith('.dispositions') && counts[key],
    );
    return set[
      page +
        'ConditionsQuestion.' +
        (values[page + '.days'] === '365' ? 'full' : 'partial') +
        (sold ? '.sale' : '')
    ];
  }
  if (page === 'rentalIncome' && path.includes('.cca.') && k !== 'meetsConditions')
    return set['rentalSaleHelp.' + k];
  if (page === 'rentalIncome' && k !== 'meetsConditions') return set['coOwnerHelp.' + k];
  if (k === 'receivedRetirementPensionAllYear') return set.CPP_ELECTION_QUESTION;
  if (k === 'pensionFromSpouseDeath') return prompts.t4aSlips.SPOUSE_DEATH_QUESTION;
  if (k === 'meetsConditions' && sample?.input[page] && !path.includes('.cca.')) {
    const fixed =
      page === 'rentalIncome' ? set.rentalConditionsQuestion : set[page + 'ConditionsQuestion.example'];
    if (fixed) return fixed;
  }
  if (page === 'canadaWorkersBenefit' && !couple() && ['claimBasic', 'claimDisabilitySupplement'].includes(k))
    return;
  if (k === 'treatyExempt') return prompts.foreignIncome.TREATY_EXEMPT_QUESTION;
  if (page === 'benefits' && ['ccb', 'cgeb'].includes(k))
    return set[
      k + (path.includes('.children.') ? 'Child' : '') + 'Conditions.' + (couple() ? 'couple' : 'single')
    ];
  if (page === 'volunteer' && k === 'had200EligibleHours')
    return set['VOLUNTEER_HOURS_QUESTIONS.' + values['volunteer.claim']];
  if (page === 'otherDependants' && path.includes('.eligibleDependant.meetsConditions'))
    return set['ADULT_CARE_QUESTIONS.eligibleDependantConditions'];
  if (page === 'canadaWorkersBenefit' && path === 'canadaWorkersBenefit.advancedBasic')
    return set.CWB_ADVANCES_QUESTION;
  if (k === 'meetsConditions' && page === 'selfEmployment')
    return set['selfEmploymentConditionsQuestion.' + (values['selfEmployment.kind'] || 'business')];
  if (k === 'meetsConditions' && page === 'rentalIncome')
    return set[path.includes('.cca.') ? 'rentalCcaConditionsQuestion' : 'rentalConditionsQuestion'];
  if (k === 'meetsConditions' && page === 'businessCca')
    return set['businessCcaConditionsQuestion.' + (values['businessCca.days'] === '365' ? 'full' : 'partial')];
  if (k === 'meetsConditions' && page === 'businessVehicle') {
    const n = values['businessVehicle.cca.class'],
      passenger = values['businessVehicle.cca.passenger'] === 'true',
      opening = values['businessVehicle.cca.openingUcc'];
    const variant = n
      ? 'Class ' +
        n +
        (passenger ? ' passenger' : ' other') +
        (opening && opening !== '0.00' ? ' opening' : ' purchase')
      : values['businessVehicle.lease.year']
        ? 'lease'
        : values['businessVehicle.interest.vehicle'] || 'running';
    return set['businessVehicleConditionsQuestion.' + variant] || set['businessVehicleConditionsQuestion.running'];
  }
  const suffix = page === 'partnerTransfers' && path.split('.').length === 3 ? path.slice(page.length + 1) : k;
  return (
    Object.entries(set).find(([id]) => id.endsWith('.' + suffix))?.[1] ||
    Object.entries(set).find(([id]) => aliases[k]?.test(id))?.[1]
  );
}

const hasAmount = (v) => v && !/^0+(\.0+)?$/.test(v);
function sharedRental(prefix) {
  return entered(prefix + 'ownershipPercent') && Number(values[prefix + 'ownershipPercent']) < 100;
}
function applicable(path) {
  const k = path.split('.').at(-1);
  const parent = path.slice(0, -k.length);
  if (
    page === 'selfEmployment' &&
    values['selfEmployment.earlierOnly'] === 'true' &&
    slipAmount('t4aSlips', values['selfEmployment.kind'] === 'commission' ? 'box020' : 'box048') &&
    !['selfEmployment', 'kind', 'commissionMethod', 't4aReportedEarlier', 'meetsConditions'].includes(k)
  )
    return false;
  if (k === 'coOwnerExpenses') return sharedRental(parent);
  if (k === 'joint') return selected.has('jointInvestmentConditions');
  if (k === 'commissionMethod') return values['selfEmployment.kind'] === 'commission';
  if (k === 't4aReportedEarlier')
    return (
      slipAmount('t4aSlips', values['selfEmployment.kind'] === 'commission' ? 'box020' : 'box048') &&
      values['selfEmployment.commissionMethod'] !== 'cash'
    );
  if (k === 'hasPropertyAtYearEnd') return !!counts[parent + 'dispositions'];
  if (k === 'rentalGroup')
    return !!counts[parent + 'dispositions'] && !!counts['rentalIncome.additionalProperties'];
  if (k === 'classCapitalCost')
    return (
      !!counts[parent + 'dispositions'] &&
      values[parent + 'hasPropertyAtYearEnd'] === 'true' &&
      !['8', '12'].includes(values[parent + 'class'])
    );
  if (k === 'homeOfficeOtherJob')
    return selected.has('employmentExpenses') && populated('employmentExpenses.homeOffice');
  if (k === 'partMonthsCount') return entered(parent + 'partMonths');
  if (k === 'newWorkplaceDeduction') return selected.has('movingExpenses');
  if (k === 'spousal') return couple();
  if (page === 't4rifSlips' && k === 'box24') return values[parent + 'spousal'] === 'true';
  if (k === 'received' && page === 'spousalPlan')
    return Object.entries(values).some(
      ([id, v]) => id.endsWith('.spousal') && v === 'true' && selected.has(id.split('.')[0]),
    );
  if (
    page === 'employmentExpenses' &&
    ['advertising', 'entertainment', 'insurance', 'propertyTaxes'].includes(k) &&
    !path.includes('.vehicle.')
  )
    return values['employmentExpenses.method'] === 'commission';
  if (excluded[page]?.includes(k)) return false;
  if (path === 'partner.meetsConditions' && values['partner.claimPartnerAmount'] === 'false') return false;
  if (k === 'partner' && page === 'canadaWorkersBenefit' && !couple()) return false;
  if (page === 'pensionSplit' && values['pensionSplit.role']) {
    if (k === 'monthsTogether') return values['pensionSplit.role'] === 'transferring';
    if (['taxDeducted', 'pensionAmountFromSplit'].includes(k)) return values['pensionSplit.role'] === 'receiving';
  }
  if (k === 'eligibleDependantConditions')
    return Object.entries(values).some(
      ([key, v]) => key.startsWith('dependentChildren.') && key.endsWith('.claim') && v === 'eligibleDependant',
    );
  if (page === 'otherDependants' && k === 'eligibleDependant' && couple()) return false;
  if (k === 'box018Plan') return hasAmount(values[path.replace('box018Plan', 'box018')]);
  if (page === 'benefits') {
    const date = (prefix) =>
      values[prefix + 'birthYear'] + '-' + String(values[prefix + 'birthMonth']).padStart(2, '0');
    const birth = date(path.slice(0, -k.length)),
      dates = preview.benefitDates;
    const ccb = values['benefits.ccb'] === 'yes',
      cgeb = values['benefits.cgeb'] === 'yes';
    if (k !== 'stable' && values['benefits.stable'] !== 'true') return false;
    if (k === 'partnerSplitIncome') return couple() && (ccb || cgeb);
    if (k === 'cgebPartner') return couple() && cgeb;
    if (k === 'under19Exception') return values.maritalStatus === 'single' && cgeb && date('') >= dates.under19;
    if (k === 'newcomerInfo') return cgeb;
    if (k === 'children') return ccb || cgeb;
    if (path.includes('.children.')) {
      if (k === 'ccb') return ccb && birth >= dates.ccb;
      if (k === 'cgeb') return cgeb && birth >= dates.cgeb;
      if (k === 'disabilityTaxCredit')
        return ccb && birth >= dates.ccb && values[path.replace(k, 'ccb')] === 'true';
      if (k === 'birthdayOnFirst')
        return (
          cgeb &&
          dates.first.includes(birth) &&
          (!couple() || values['benefits.cgebPartner'] === 'yes') &&
          values[path.replace(k, 'cgeb')] === 'true'
        );
    }
  }
  return true;
}
const labelsByPath = {
  'childCare.childrenBorn2019OrLater': 'Children born in 2019 or later',
  'childCare.childrenBorn2009To2018': 'Children born from 2009 to 2018',
  'childCare.childrenWithDisability': 'Children eligible for the disability tax credit',
  'clergyResidence.clergyBox30': 'Clergy housing and utilities in T4 box 30',
  'clergyResidence.providedBenefit': 'Housing benefit provided by your employer',
  'clergyResidence.ownedOrRented': 'Home you owned or rented',
  'rdspRepayment.amount': 'RDSP income you repaid in 2025',
  'employmentExpenses.meals': 'Travel meals',
  'employmentExpenses.entertainment': 'Client entertainment',
  'spousalPlan.received': 'Withdrawals from your plan',
  'spousalPlan.received.prior': 'Earlier withdrawals and unused contributions',
  'wageLossReplacement.payments': 'Payments from the plan',
  'wageLossReplacement.contributions': 'Your contributions',
  'wageLossReplacement.unusedContributions': 'Unused contributions from previous years',

  'businessCca.days': 'Days in the business year',
  'farmCca.days': 'Days in the farm year',
  'businessCca.classes.hasPropertyAtYearEnd': 'Did you still own anything in this class at year-end?',
  'farmCca.classes.hasPropertyAtYearEnd': 'Did you still own anything in this class at year-end?',
  'businessCca.classes.openingUcc': 'Undepreciated capital cost at the start of the year',
  'farmCca.classes.openingUcc': 'Undepreciated capital cost at the start of the year',
  'childCare.study': 'School attendance · Part D',
  'rentalIncome.cca': 'Rental sales and depreciation',

  't4aSlips.box131': 'Box 131 · RDSP income',
  't4rifSlips.box24': 'Box 24 · Excess amount',
  'businessVehicle.businessKm': '1 · Kilometres driven for business',
  'businessVehicle.totalKm': '2 · Total kilometres driven',
  'businessVehicle.fuel': '3 · Fuel and oil',
  'businessVehicle.interest': '4 · Interest on your vehicle loan',
  'businessVehicle.insurance': '5 · Insurance',
  'businessVehicle.licence': '6 · Licence and registration',
  'businessVehicle.maintenance': '7 · Maintenance and repairs',
  'businessVehicle.lease': '8 · Passenger vehicle lease',
  'businessVehicle.electricity': '9 · Electricity for a zero-emission vehicle',
  'businessVehicle.other': '10 · Other running costs, such as roadside assistance',
  'businessVehicle.parking': '14 · Business parking fees',
  'businessVehicle.supplementaryInsurance': '15 · Extra insurance for business use',
  'businessVehicle.cca': 'Vehicle depreciation (CCA)',
  'employmentExpenses.vehicle.other': 'Other vehicle running costs',
  'employmentExpenses.otherExpenses': 'Other job expenses, such as work calls',
  'employmentExpenses.homeOffice.other': 'Other home office costs, such as rent',
  'selfEmployment.homeOffice.other': 'Other home office costs, such as rent',
  'selfEmployment.goodsSold.otherCosts': 'Other costs of making goods for sale',
  'selfEmployment.expenses.other': 'Other business expenses without a separate line',
  'selfEmployment.expenses.fuel': 'Fuel for equipment, excluding vehicles',
  'selfEmployment.kind': 'Type of income',
  'selfEmployment.sales': 'Sales, fees or commissions',
  'selfEmployment.otherIncome': 'Other business income, such as recovered debts',
  'rentalIncome.otherIncome': 'Other rental income, such as lease premiums',
  'rentalIncome.personalPortion': 'Personal share of the expenses above',
  'rentalIncome.expenses.other': 'Other rental expenses, such as uncollectible rent',
  'dividendsWithoutSlip.other': 'Canadian dividends other than eligible dividends',
  'investmentExpenses.otherExpenses': 'Other investment expenses without a separate line',
  't4aOas.box18': 'Box 18 · Taxable pension',
  't4aOas.box20': 'Box 20 · Overpayment recovered',
  't4aOas.box21': 'Box 21 · Net federal supplements',
  't4aOas.box22': 'Box 22 · Income tax deducted',
  't4aSlips.box016': 'Box 016 · Pension or superannuation',
  't4aSlips.box018': 'Box 018 · Lump-sum payments',
  't4aSlips.box022': 'Box 022 · Income tax deducted',
  't4aSlips.box024': 'Box 024 · Annuities',
  't4rifSlips.box16': 'Box 16 · Taxable amounts',
  't4rifSlips.box22': 'Box 22 · Other income or deductions',
  't4rifSlips.box28': 'Box 28 · Income tax deducted',
  't4aSlips.box124': 'Box 124 · Board and lodging',
  't4aSlips.box116': 'Box 116 · Medical travel',
  'rrsp.unusedContributions': 'Unused contributions from earlier years',
  'rrsp.deductionLimit': '2025 RRSP deduction limit',
};
const rare = {
  t4Slips: [
    ...info,
    'box39',
    'box41',
    'box42',
    'box43',
    'box77',
    'box87',
    'box91',
    'box92',
    'box28',
    'box45',
    'box46',
    'box52',
    'box66',
    'box67',
    'box85',
  ],
  t4aSlips: ['box116', 'box124', 'box020', 'box028', 'box042', 'box048', 'box105', 'box130'],
  t4aOas: ['box20', 'box21'],
  'selfEmployment.expenses': ['badDebts', 'management', 'salaries', 'propertyTaxes', 'fuel', 'delivery', 'other'],
  donations: [
    'foreignUniversities',
    'unitedNationsAndForeignCharities',
    'ecologicalAndCultural',
    'ecologicalFeb2014To2015',
  ],
};
const populated = (path) =>
  Object.entries(values).some(([key, v]) => (key === path || key.startsWith(path + '.')) && v !== '');
const used = new Set();
function renderFields(path, type) {
  if (!applicable(path)) return '';
  if (path === 'spousalPlan.line10') {
    const text = prompts.spousalPlan['SPOUSAL_PLAN_QUESTIONS.copied'];
    used.add(text);
    return instructions(text, 'Which amounts to copy') + field(path, 'Form T2205 · Line 10', 'money');
  }
  if (path.endsWith('.t4aReportedEarlier'))
    return (
      field(path, '', 'money', promptFor(path)) +
      field(
        page + '.earlierOnly',
        'Was this payment already reported in full, with no activity this year?',
        'boolean',
      )
    );

  if (path === 'rentalIncome.additionalProperties')
    return cards(path, 'Rental group', (at) => renderFields(at, type.repeat));
  if (path === 'jointInvestmentConditions')
    return field(path, '', 'boolean', prompts.jointInvestmentConditions.JOINT_INVESTMENT_QUESTION);
  if (path.endsWith('.joint'))
    return (
      field(path, 'Joint investment', 'boolean') +
      paragraphs(prompts.jointInvestmentConditions['JOINT_ENTRY_HELP.' + page])
    );

  const k = path.split('.').at(-1);
  const prompt = promptFor(path);
  if (prompt) used.add(prompt);
  if (typeof type === 'string' || Array.isArray(type)) {
    if (k === 'claim' && page === 'dependentChildren' && couple())
      type = type.filter((x) => x !== 'eligibleDependant');
    const plainPath = path
      .replace(/\.\d+(?=\.)/g, '')
      .replace('rentalIncome.additionalProperties.', 'rentalIncome.');
    const label =
      labelsByPath[plainPath] ??
      (page === 't4Slips' && k === 'box10'
        ? 'Box 10 · Province of employment'
        : page === 't4Slips' && boxes[k]
          ? pretty(k) + ' · ' + boxes[k]
          : k === page
            ? titles[k] || pretty(k)
            : pretty(k));
    return field(path, label, type, prompt);
  }
  if (type.repeat) {
    const n = counts[path] ?? (k === 'children' ? 0 : 1);
    const noun = k.endsWith('Slips')
      ? 'slip'
      : k === 'children' || k === 'dependentChildren'
        ? 'child'
        : k === 'classes'
          ? 'class'
          : 'entry';
    const child = noun === 'child' && n > 1;
    const shown = childrenShown[path] ?? 0;
    const selector = child
      ? '<div class="child-switch" role="group" aria-label="Choose a child">' +
        Array.from(
          { length: n },
          (_, i) =>
            `<button type="button" data-go="child:${path}:${i}" aria-pressed="${i === shown}">${caption('child' + i, 'Child ' + (i + 1))}</button>`,
        ).join('') +
        '</div>'
      : '';
    const rows = Array.from({ length: n }, (_, i) => {
      const body = renderFields(path + '.' + i, type.repeat);
      return `<section ${child && i !== shown ? 'hidden' : ''}><div class="row"><h2>${noun === 'child' ? caption('child' + i, 'Child ' + (i + 1)) : pretty(noun) + ' ' + (i + 1)}</h2>${i === n - 1 && (i || k === 'children') ? btn('Remove', 'remove:' + path) : ''}</div>${noun === 'child' ? nameField('child' + i, 'First name') : ''}${body}</section>`;
    }).join('');
    return (
      wording(path, prompt) +
      selector +
      rows +
      (child && shown < n - 1 ? btn('Next child →', 'child:' + path + ':' + (shown + 1), 'outline') + ' ' : '') +
      btn('+ Add ' + noun, 'add:' + path, 'outline')
    );
  }
  const plain = path.replace(/\.\d+$/, '');
  const preferred =
    preview.order[plain.replace('rentalIncome.additionalProperties', 'rentalIncome')]?.filter((k) => k in type) ||
    [];
  const keys = [...new Set([...preferred, ...Object.keys(type)])];
  const extra = (rare[plain] || []).filter((key) => key in type);
  const last = keys.filter((key) => key.startsWith('hasOther') || key === 'meetsConditions');
  const group = (list) => list.map((key) => renderFields(path + '.' + key, type[key])).join('');
  const simple = keys.filter((key) => !extra.includes(key) && !last.includes(key));
  const slipBoxes = (list) =>
    list.filter((key) => /^box\d+[A-Z]?$/.test(key)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const layout = (list) => {
    const numbered = slipBoxes(list);
    return (
      (numbered.length ? '<div class="grid">' + group(numbered) + '</div>' : '') +
      group(list.filter((k) => !numbered.includes(k)))
    );
  };
  const rows =
    layout(simple) +
    (extra.length
      ? detail(
          'More · ' + (plain.startsWith('t4') ? 'boxes and codes' : 'other amounts'),
          layout(extra),
          extra.some((key) => populated(path + '.' + key)),
        )
      : '') +
    group(last);
  if (path === page || /^\d+$/.test(k)) return rows;
  return detail(labelsByPath[path] || pretty(k), wording(path, prompt) + rows, populated(path));
}
function entry() {
  used.clear();
  conditions.length = 0;
  if (page === 'rentalIncome') return heading(titles[page]) + rentalSteps();
  if (page === 'selfEmployment') return heading(titles[page]) + businessSteps();
  if (['businessCca', 'farmCca'].includes(page)) return heading(titles[page]) + equipmentSteps(page);
  if (page === 't5013Slips') return heading(titles[page]) + partnershipSteps();
  if (page === 't5Slips') return heading(titles[page]) + t5Steps();
  if (page === 'benefits') {
    const grouped = (title, keys) => panel(title, rowsFor(page, fields[page], keys));
    return (
      heading(titles[page]) +
      grouped('Your household', ['stable']) +
      grouped('Child benefit', ['ccb']) +
      grouped('Groceries benefit', ['cgeb']) +
      grouped('Benefit eligibility', ['newcomerInfo', 'partnerSplitIncome', 'cgebPartner', 'under19Exception']) +
      benefitChildren()
    );
  }
  if (['businessVehicle', 'pensionSplit', 'investmentExpenses'].includes(page)) {
    const keys = preview.order[page] || Object.keys(fields[page]);
    const costs = keys.filter((key) => key !== 'meetsConditions');
    const body =
      page === 'businessVehicle'
        ? panel('Distance and running costs', rowsFor(page, fields[page], costs.slice(0, 7))) +
          panel('Other vehicle costs', rowsFor(page, fields[page], costs.slice(7)))
        : panel(titles[page], rowsFor(page, fields[page], costs));
    const path = page + '.meetsConditions';
    return (
      heading(titles[page]) +
      body +
      checkPanels(
        page === 'businessVehicle'
          ? 'Vehicle conditions'
          : page === 'pensionSplit'
            ? 'Splitting conditions'
            : 'Investment conditions',
        path,
        promptFor(path),
      )
    );
  }
  if (claimScreens[page]) return heading(titles[page]) + claimScreens[page]();
  let body = renderFields(page, fields[page]);
  if (page === 'jointInvestmentConditions') return heading(titles[page]) + body;
  if (page === route().find((id) => ['t4aSlips', 't4rifSlips', 't4rspSlips'].includes(id)))
    body += renderFields('pensionFromSpouseDeath', 'boolean');
  const linked = {
    otherDependants: ['otherDependantsConditions'],
    dependentChildren: ['eligibleDependantConditions'],
    t3Slips: ['t3Conditions'],
    foreignIncome: ['foreignIncomeConditions', 'foreignTaxConditions'],
  };
  for (const id of linked[page] || []) body += renderFields(id, fields[id]);
  const help = [];
  for (const [key, text] of Object.entries(prompts[page] || {})) {
    if (
      confirmationByText.has(text) ||
      key === 'SPOUSE_DEATH_QUESTION' ||
      key.endsWith('.example') ||
      key === 'BOX018_QUESTION' ||
      used.has(text) ||
      /^(selfEmployment|businessCca|businessVehicle)ConditionsQuestion/.test(key)
    )
      continue;
    if (
      page === 'pensionSplit' &&
      ['monthsTogether', 'taxDeducted', 'pensionAmountFromSplit'].includes(key.split('.')[1])
    )
      continue;
    if (page === 'dependentChildren' && key === 'CHILD_QUESTIONS.eligibleDependantConditions') continue;
    if (page === 'partner' && key.endsWith('.meetsConditions') && values['partner.claimPartnerAmount'] === 'false')
      continue;
    if (
      key.startsWith('rentalSaleHelp.') ||
      key.startsWith('coOwnerHelp.') ||
      key === 'minimumTaxCarryingCharges' ||
      key.startsWith('minimumTaxQuestions.minimumTaxCarryingCharges') ||
      key === 'commissionEarlier' ||
      key === 't4aReportedEarlierQuestion' ||
      key === 'commissionMethodQuestion' ||
      key === 'SPOUSAL_PLAN_QUESTIONS.spousal' ||
      key === 'SPOUSAL_PLAN_QUESTIONS.box24'
    )
      continue;
    if (page === 'clergyResidence' || (page === 'spousalPlan' && key !== 'SPOUSAL_PLAN_QUESTIONS.copied'))
      continue;
    if (page === 'benefits' || (key.startsWith('CWB_PARTNER') && !couple())) continue;
    if (page === 'volunteer' && key.startsWith('VOLUNTEER_HOURS') && values['volunteer.claim']) continue;
    used.add(text);
    const title = key.startsWith('rentalCcaFieldHelp.')
      ? 'Class ' + key.split('.')[1] + ' · ' + pretty(key.split('.')[2])
      : key.startsWith('EMPLOYMENT_EXPENSE_GROUPS')
        ? key.split('.')[1]
        : points(text)[0];
    help.push(detail(escapeText(title), guidance(key, points(text).slice(title === points(text)[0] ? 1 : 0))));
  }
  return (
    heading(stepLabel(page)) +
    (page === 'partner'
      ? '<p>This estimate is for one person. Your partner needs a separate estimate.</p>' +
        nameField('partner', 'First name')
      : '') +
    (help.length ? detail('Questions and instructions', help.join('')) : '') +
    body
  );
}
function visibleGroups() {
  const active = new Set([...selected, 'always']);
  const any = (...keys) => keys.some((k) => selected.has(k));
  for (const id of Object.keys(topics)) if (values[id] === 'true') active.add(id);
  const box = (section, ...keys) =>
    selected.has(section) &&
    Object.entries(values).some(
      ([path, v]) => path.startsWith(section + '.') && keys.includes(path.split('.').at(-1)) && hasAmount(v),
    );
  if (box('t4Slips', 'box38', 'box39', 'box41', 'box90', 'box91', 'box92')) active.add('optionBoxes');
  if (box('t4aSlips', 'box131')) active.add('rdspBox');
  if (any('farming', 'selfEmployment', 't4Slips', 'otherEmploymentIncome')) active.add('work');
  if (
    any(
      't5Slips',
      't3Slips',
      't5013Slips',
      'dividendsWithoutSlip',
      'foreignIncome',
      'investmentExpenses',
      'capitalGains',
      'otherInterest',
    ) ||
    active.has('extraSavings')
  )
    active.add('investments');
  if (Number(values.birthYear) >= preview.minorFrom) active.add('minor');
  if (box('t5Slips', 'box10', 'box11', 'box12', 'box24', 'box25', 'box26')) active.add('t5Dividends');
  if (box('t5013Slips', 'box104', 'box116')) active.add('work');
  if (box('t5013Slips', 'box151')) active.add('partnershipGain');
  if (box('t5013Slips', 'box135', 'box171')) active.add('foreignBoxes');
  if (box('t5013Slips', 'box129', 'box130', 'box131', 'box132', 'box133', 'box134')) active.add('dividendIncome');
  if (box('t5Slips', 'box18')) active.add('t5Gain');
  if (box('t5Slips', 'box15', 'box16') || box('t3Slips', 'box25', 'box34', 'foreignCapitalGains'))
    active.add('foreignBoxes');
  if (active.has('t5Dividends') || any('dividendsWithoutSlip') || box('t3Slips', 'box23', 'box49'))
    active.add('dividendIncome');
  if (box('t4Slips', 'box46')) active.add('payrollGift');
  if (box('t4aSlips', 'box105')) active.add('awardBox');
  if (
    any('dependentChildren') &&
    Object.entries(values).some(
      ([key, v]) => /^dependentChildren\.\d+\.disability\./.test(key) && (v === 'true' || /^\d/.test(v)),
    )
  )
    active.add('childDisability');
  if (any('canadaWorkersBenefit') && values['canadaWorkersBenefit.hasEligibleDependant'] === 'true')
    active.add('workersChild');
  if (any('dependentChildren'))
    for (const [key, v] of Object.entries(values))
      if (/^dependentChildren\.\d+\.claim$/.test(key)) {
        if (v === 'eligibleDependant') active.add('eligibleChild');
        if (v === 'childAmount') active.add('childAmount');
      }
  if (couple() && values['partner.claimPartnerAmount'] === 'true') active.add('partnerClaim');
  if (couple() && values['partner.caregiver'] === 'true') active.add('partnerCare');
  return sections.filter(({ when }) =>
    when.split(' ').some((term) => term.split('+').every((id) => active.has(id))),
  );
}
function scopePage() {
  const groups = visibleGroups();
  const pages = [];
  for (const { title: original, ids } of groups) {
    const title = person('partner') ? original.replace(/your partner/i, () => person('partner')) : original;
    const questions = ids
      .map((id) =>
        id === 'selfEmployment' ? businessChecks() : field('scope.' + id, '', 'boolean', checks[id].ask),
      )
      .join('');
    const group =
      '<section class="scope-group"><h2>' +
      escapeText(title) +
      '</h2>' +
      questions +
      (ids.length > 1 ? btn('None of these apply to me', 'none:' + ids[0], 'outline') : '') +
      '</section>';
    const previous = pages.at(-1);
    if (previous && previous.size + ids.length <= 3) {
      previous.body += group;
      previous.size += ids.length;
    } else pages.push({ title, body: group, size: ids.length });
  }
  return (
    heading('Last checks', 'Answer each question or choose “None of these apply to me” for a whole group.') +
    pages.map(({ title, body }) => panel(title, body.replace('<h2>' + escapeText(title) + '</h2>', ''))).join('')
  );
}
function review() {
  return (
    heading(
      fullName() ? 'Review for ' + escapeText(fullName()) : 'Review',
      sample
        ? 'Your fixed example is unchanged by edits.'
        : 'Choose an example next. Your entries will not be calculated.',
    ) +
    outstanding() +
    route()
      .slice(0, -3)
      .map((id) => {
        const rows =
          id === 'scope'
            ? visibleGroups().flatMap(({ ids }) => ids.map((key) => ['scope.' + key, values['scope.' + key]]))
            : Object.entries(values).filter(
                ([key, v]) =>
                  v !== '' &&
                  (id === 'about'
                    ? [
                        'province',
                        'birthMonth',
                        'birthYear',
                        'maritalStatus',
                        'hasDependants',
                        'childrenAtHome',
                        'statusChangedIn2025',
                        lastYear,
                        'residentOfSaskatchewanAllYear',
                      ].includes(key)
                    : key.startsWith(id + '.') ||
                      key === id ||
                      (id === 't5013Slips' && key === 't5013Conditions') ||
                      (id === 'farmLandSales' && key.startsWith('capitalGainsDeduction.'))),
              );
        return `<section><div class="row"><h2>${stepLabel(id)}</h2>${btn('Edit', 'edit:' + id)}</div>${
          id === 'year'
            ? orderedTopics().map(slipTitle).join(' · ') || 'None selected'
            : id === 'pick'
              ? [...selected]
                  .map(stepLabel)
                  .concat(
                    Object.keys(topics)
                      .filter((k) => values[k] === 'true')
                      .map((k) => topics[k]),
                  )
                  .join(' · ')
              : rows.length
                ? detail(
                    'View entries',
                    rows
                      .map(([key, v]) =>
                        row(
                          id === 'scope'
                            ? escapeText(points(checks[key.slice(6)].ask)[0])
                            : key
                                .split('.')
                                .map((k, i) =>
                                  /^\d{4}$/.test(k) && id === 'farming'
                                    ? 'Line ' + k
                                    : /^\d+$/.test(k)
                                      ? /^(dependentChildren|benefits\.children)\.\d+\./.test(key)
                                        ? escapeText(childLabel(k))
                                        : '#' + (Number(k) + 1)
                                      : pretty(k),
                                )
                                .join(' · '),
                          escapeText(key === 'birthMonth' ? months[v - 1] : pretty(v)),
                        ),
                      )
                      .join(''),
                  )
                : id === 'scope'
                  ? 'No items marked Yes.'
                  : '—'
        }</section>`;
      })
      .join('')
  );
}
function samples() {
  return (
    heading('Fixed examples', 'Walk through a hand-worked return or go straight to its outcome.') +
    examples
      .map(
        ({ title, stop }, i) =>
          `<section class="row"><b>${title}</b><div class="actions">${btn('Walk through', 'try:' + i, 'outline')}${btn(stop ? 'See reason' : 'See estimate', 'open:' + i)}</div></section>`,
      )
      .join('')
  );
}
const disclaimer =
  '<p>This is a fixed estimate. BrightTax is not certified by the CRA and cannot file a return.</p>';
function workings(lines) {
  return [...new Set(lines.map((l) => l.form))]
    .map(
      (form) =>
        `<details class="form"><summary>${form}${forms[form] ? ' · ' + forms[form] : ''}</summary>${lines
          .filter((l) => l.form === form)
          .map(
            (l) =>
              `<details><summary><span>${escapeText(l.part ? l.part + ' · ' : '')}Line ${escapeText(l.line)} ${form === 'T1' ? labels[l.line] || '' : ''}</span><strong>${l.amount ? dollars(l.amount) : (l.count ?? l.ratio ?? '—')}</strong></summary><p>${escapeText(l.working)}</p></details>`,
          )
          .join('')}</details>`,
    )
    .join('');
}
function result() {
  const { lines, benefitLines, title, checklist } = sample;
  const amount = (id) => lines.find((l) => l.form === 'T1' && l.line === id)?.amount;
  const balance = amount('167');
  return (
    `<div class="kicker">Sample · ${title}</div>` +
    heading(
      (fullName() ? escapeText(estimateLabel()) + '<br>' : '') +
        (balance === '0.00'
          ? 'No refund or balance owing'
          : balance.startsWith('-')
            ? 'Estimated refund'
            : 'Estimated balance owing'),
    ) +
    `<div class="total">${dollars(balance.replace('-', ''))}</div>${disclaimer}${minimumResult(lines)}<h2>How it adds up</h2>` +
    ['42000', '42100', '42800', '43500', '43700', '44800', '45000', '48200']
      .filter((id) => amount(id))
      .map((id) => row(labels[id] + ' · ' + id, dollars(amount(id))))
      .join('') +
    (benefitLines
      ? `<h2>Separate benefit estimates</h2><p>July 2026 to June 2027 · These payments are separate from your tax refund.</p>${benefitLines
          .filter((l) => l.line === 'Annual')
          .map((l) => row(names[l.form.toLowerCase()], dollars(l.amount)))
          .join('')}${detail('Benefit payments and workings', workings(benefitLines))}`
      : '') +
    '<h2>Checklist</h2>' +
    '<ul class="result-list">' +
    checklist.map(({ message }) => '<li>' + escapeText(message) + '</li>').join('') +
    '</ul>' +
    `<section class="screen print-options"><h2>Print your estimate</h2>${tick('full', 'I want to print the full line-by-line workings.')}${btn('Print', 'print', 'outline')}</section><div class="workings"><h2>Line by line</h2>${workings(lines)}</div>`
  );
}

function draw(focus) {
  const path = route(),
    index = path.indexOf(page);
  const end = page === 'result';
  if (selected.has(page) && !progress[page]) progress[page] = 'In progress';
  const screen = {
    0: start,
    about,
    year: yearPage,
    pick: picker,
    scope: scopePage,
    review,
    result,
    nextSteps,
    samples,
  };
  const reason = stop || (end && sample.stop);
  const body = reason
    ? heading('BrightTax cannot estimate this') +
      '<p>' +
      escapeText(reason) +
      '</p><p>Check your entries or take this question to a tax professional before continuing.</p><p>BrightTax is not certified by the CRA and cannot file a return.</p>'
    : (screen[page] || entry)();
  const summary = Object.keys(errors).length
    ? `<div class="mistakes" tabindex="-1"><b>Check these entries</b>${Object.entries(errors)
        .map(([key, msg]) => btn(msg, 'focus:' + key))
        .join('')}</div>`
    : '';
  const next =
    page === 'review'
      ? unfinished().length
        ? 'Finish next item'
        : sample
          ? sample.stop
            ? 'See reason'
            : 'See estimate'
          : 'View samples'
      : editing
        ? 'Back to review'
        : 'Continue';
  const action =
    page === 'nextSteps' || (end && reason)
      ? btn('View samples', 'samples', 'outline')
      : reason
        ? btn('Check my entry', 'retry', 'primary')
        : end
          ? btn('What to do next →', 'next', 'primary')
          : page === 'about' && values.province !== 'Saskatchewan'
            ? ''
            : btn(next + ' →', 'next', 'primary');
  const nav = `<div class="bottom screen">${btn('← Back', 'back')}${selected.has(page) && !reason ? btn('Skip for now', 'later') : ''}${action}</div>`;
  app.innerHTML =
    page === '0'
      ? body
      : `<div class="layout"><aside><div class="kicker">${caption('estimate', '2025 estimate')}</div>${index < 0 ? '' : path.map((id, i) => `<div class="step" ${id === page ? 'aria-current="step"' : ''}><span>${i + 1}</span>${statusLabel(id)}</div>`).join('')}</aside><form autocomplete="off" novalidate>${index < 0 ? '' : `<div class="mobile">Step ${index + 1} of ${path.length} · ${statusLabel(page)}</div>`}${sample && !end && index >= 0 ? `<p class="notice">Sample · ${sample.title}</p>` : ''}${summary}${body}${index < 0 ? btn('← Home', '0') : nav}</form></div>`;
  app.insertAdjacentHTML('beforeend', clearPrompt());
  syncConfirmations();
  prepareParts();
  if (page === 'pick') updatePicker();
  if (page === 'year') refreshChoices();
  document.title = (steps[page] || '2025 estimate') + ' · BrightTax';
  if (focus) {
    const target = document.getElementById(focus) || document.getElementById(focus + 'true');
    if (target) {
      revealPart(target);
      for (let p = target.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
      target.focus({ preventScroll: true });
      return;
    }
  }
  window.scrollTo(0, 0);
  (app.querySelector('.mistakes') || app.querySelector('h1')).focus({ preventScroll: true });
}
function validate() {
  const reason = stepStop() || (currentPart >= parts.length - 1 && claimStop());
  if (reason) return reason;
  if (claimScreens[page]) {
    for (const input of app.querySelectorAll('input[type=radio][value=true],select')) {
      if (input.name === 'farming.lossType' || input.closest('[hidden]') || values[input.name]) continue;
      errors[input.name] =
        'Choose an answer for “' +
        escapeText((input.closest('fieldset')?.querySelector('legend') || input.labels[0]).textContent) +
        '”.';
    }
  }
  if (page === 'farmCca' && soldBuildings().length) {
    for (const el of parts[currentPart]?.querySelectorAll('select,input[name]') || []) {
      if (el.closest('[data-condition][hidden]') || values[el.name] || el.name.endsWith('.claim')) continue;
      errors[el.name] = 'Complete the building details or choose Skip for now.';
    }
  }
  if (page === 't5013Slips') {
    for (const input of parts[currentPart]?.querySelectorAll('[name]') || []) {
      const k = input.name,
        v = values[k];
      if (input.closest('[data-condition][hidden]')) continue;
      if (k.endsWith('.box002')) {
        if (!v) errors[k] = prompts.t5013Slips['T5013_QUESTIONS.box002'];
        else if (!['0', '1'].includes(v)) return preview.entryStops.T5013_PARTNER;
      }
      if ((k.endsWith('.box003') && v && v !== 'CAN') || (k.endsWith('.box004') && v && v !== '1'))
        return preview.entryStops.T5013_RECIPIENT;
      if (k.endsWith('.box147') && v && v !== 'ordinary') return preview.entryStops.T5013_INVESTMENT;
      if (!v && /\.(box147|hasOtherBoxesOrCodes|treatyExempt)$/.test(k))
        errors[k] = 'Answer the question about ' + pretty(k.split('.').at(-1)) + '.';
    }
    if (
      currentPart === parts.length - 1 &&
      parts[currentPart].querySelector('[data-answer="t5013Conditions"]') &&
      values.t5013Conditions === 'false'
    )
      return preview.entryStops.T5013_CONDITIONS;
  }
  if (page === 'about') {
    if (!values.province) {
      errors.province = 'Choose your province or territory.';
      return;
    }
    if (values.province !== 'Saskatchewan') return stops.RESIDENCY_REASON;
    for (const [key, label] of Object.entries({
      birthYear: 'birth year',
      birthMonth: 'birth month',
      province: 'province or territory',
      residentOfSaskatchewanAllYear: 'residence all year',
      [lastYear]: 'residence in 2024',
      maritalStatus: 'marital status',
      statusChangedIn2025: 'change in status',
      hasDependants: 'other dependant claims',
      childrenAtHome: 'dependent children',
    }))
      if (!values[key]) errors[key] = 'Check your ' + label + '.';
    if (!/^[1-9]\d{3}$/.test(values.birthYear) || values.birthYear > '2025')
      errors.birthYear = 'Enter a four-digit birth year up to 2025.';
    if (
      (values.province && values.province !== 'Saskatchewan') ||
      values.residentOfSaskatchewanAllYear === 'false'
    )
      return stops.RESIDENCY_REASON;
    if (values[lastYear] === 'true') return checks[lastYear].message;
    if (values.hasDependants === 'true') return stops.DEPENDANTS_REASON;
    if (values.statusChangedIn2025 === 'true') return preview.statusReason;
    if (couple()) selected.add('partner');
    else for (const id of partnerTopics) selected.delete(id);
  }
  if (['t4aSlips', 't4rifSlips', 't4rspSlips'].includes(page) && values.pensionFromSpouseDeath === 'true')
    return preview.deathReason;
  if (page === 't4aP' && hasAmount(values['t4aP.box18'])) return preview.cppDeath;
  if (page === 't4Slips') {
    for (let i = 0; i < (counts.t4Slips ?? 1); i++) {
      const prefix = 't4Slips.' + i + '.';
      for (const [key, label] of Object.entries({
        box10: 'box 10',
        box14: 'box 14',
        hasOtherBoxesOrCodes: 'other boxes or codes',
      })) {
        if (!values[prefix + key]) errors[prefix + key] = 'Check ' + label + ' on T4 ' + (i + 1) + '.';
      }
    }
  }
  if (selected.has(page) && !sample && !Object.keys(errors).length && currentPart >= parts.length - 1) {
    const inputs = [...app.querySelectorAll('input[name],select[name]')].filter(
      (el) => !el.closest('[data-condition][hidden]'),
    );
    if (inputs.length && !inputs.some((el) => values[el.name]) && !app.querySelector('[data-confirm]:checked')) {
      errors[inputs[0].name] = 'Enter your details or choose Skip for now.';
    }
  }
  if (page === 'pick' && values.pickedAll !== 'true')
    errors.pickedAll = 'Confirm that you selected all your slips and situations.';
  if (page === 'scope') {
    const deferred = [
      'foreignPropertyReporting',
      'childCareStudy',
      'partnerMedicalAdjustments',
      'otherPersonSplitIncome',
      'cppPensionStarted',
      'cpt30ElectionOrRevocation',
      'cppDisabilityPension',
    ];
    for (const { title, ids } of visibleGroups())
      for (const id of ids) {
        const key = 'scope.' + id;
        if (document.getElementById(key + 'false')?.closest('[data-panel][hidden]')) continue;
        if (!values[key]) {
          errors[key] = 'Answer the question under “' + title + '”.';
          break;
        }
        if (values[key] === 'true' && !deferred.includes(id)) return checks[id].message;
      }
  }
  for (const input of app.querySelectorAll('input[inputmode=decimal]'))
    if (
      !input.closest('[hidden]') &&
      input.value &&
      !(input.name.endsWith('.ownershipPercent') ? /^\d+(\.\d{1,6})?$/ : /^-?\d+(\.\d{1,2})?$/).test(input.value)
    )
      errors[input.id] = 'Check the amount for ' + input.labels[0].innerText.split('\n')[0] + '.';
  for (const [key, value] of Object.entries(values)) {
    if (!key.startsWith(page + '.')) continue;
    if (page === 't5Slips') {
      if (key.endsWith('.box21') && value === 'C') return stops.T5_CANCELLED_REASON;
      if (key.endsWith('.box23') && ['3', '4', '5'].includes(value)) return stops.T5_NOT_INDIVIDUAL_REASON;
      if (key.endsWith('.box27') && value === 'true') return stops.T5_FOREIGN_CURRENCY_REASON;
    }
    if (page === 't4Slips' && key.endsWith('.box10') && ['QC', 'US', 'ZZ'].includes(value))
      return value === 'QC' ? stops.QUEBEC_PROVINCE_REASON : stops.OUTSIDE_CANADA_REASON;
    if (value === 'true' && /\.hasOtherBoxesOrCodes$/.test(key))
      return page === 't5Slips'
        ? stops.T5_OTHER_BOX_REASON
        : preview.slipStops[page]
          ? preview.slipStops[page]
          : stops.OTHER_BOX_REASON;
    if (value === 'true' && /\.(hasOtherBoxes|hasOtherAmounts|hasStoppingBoxes|box11NeedsReview)$/.test(key))
      return preview.slipStops[page];
  }
}
function go(id, last = false) {
  currentPart = last ? Infinity : 0;
  page = id;
  errors = {};
  stop = '';
  draw();
}
let direct = false;
document.addEventListener('click', (event) => {
  const action = event.target.closest('[data-go]')?.dataset.go;
  if (!action) return;
  const [op, id, childIndex] = action.split(':');
  const path = route(),
    i = path.indexOf(page);
  if (['skip', 'unsure', 'resume', 'loss'].includes(op)) progress[page] = 'In progress';
  if (['skip', 'unsure', 'resume'].includes(op)) {
    values[id] = op === 'resume' ? 'false' : op;
    draw();
    app.querySelector('[data-confirm="' + id + '"],[data-go="resume:' + id + '"]')?.focus();
    return;
  }
  if (op === 'resumeAmount') {
    delete values[id];
    draw(id);
    return;
  }
  if (op === 'loss') {
    values[id + 'loss'] = String(values[id + 'loss'] !== 'true');
    draw();
    app.querySelector('[data-go="loss:' + id + '"]').focus();
    return;
  }
  if (op === 'pensionHelp') {
    stop = preview.entryStops.FOREIGN_PENSION_EXEMPTION;
    draw();
    return;
  }
  if (op === 'programHelp') {
    stop = preview.programStop;
    draw();
    return;
  }
  if (op === 'focus') {
    const el = document.getElementById(id) || document.getElementById(id + 'true');
    if (el) {
      revealPart(el);
      for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
      el.focus();
    }
    return;
  }
  if (op === 'none') {
    progress.scope = 'In progress';
    const group = visibleGroups().find((g) => g.ids[0] === id);
    for (const key of group.ids) {
      values['scope.' + key] = 'false';
      document.getElementById('scope.' + key + 'false').checked = true;
    }
    const section = event.target.closest('section');
    const next = section.nextElementSibling || app.querySelector('.bottom');
    (next.querySelector('input[type=radio],button[data-go=next]') || event.target).focus();
    next.scrollIntoView({ block: 'start' });
    return;
  }
  if (op === 'cancelChange' || op === 'acceptChange') {
    const { accept, control } = pendingChange;
    pendingChange = undefined;
    document.getElementById('change-selection').remove();
    for (const el of app.querySelectorAll('[data-locked]')) {
      el.disabled = false;
      delete el.dataset.locked;
    }
    if (op === 'acceptChange') accept();
    else if (control.name) return draw(control.id);
    control.focus();
    return;
  }
  if (op === 'print') {
    window.print();
    return;
  }
  if (op === 'edit') {
    editing = true;
    return go(id);
  }
  if (op === 'child') {
    childrenShown[id] = Number(childIndex);
    draw();
    const active = app.querySelector('.child-switch [aria-pressed=true]');
    active.focus();
    active.scrollIntoView({ block: 'start' });
    return;
  }
  if (op === 'extraLand') {
    counts.farmLandSales = 2;
    progress.farmLandSales = 'In progress';
    if (page === 'farmLandSales') return draw('farmLandSales.1.yearAcquired');
    draw();
    parts[currentPart]?.querySelector('[name$=".landSale"]')?.focus();
    return;
  }
  if (op === 'add' || op === 'remove') {
    if (page === 'farmCca' && op === 'add' && id.endsWith('.dispositions') && buildingClass(id.slice(0, -13)))
      selected.add('farmLandSales');
    progress[page] = 'In progress';
    const n =
      counts[id] ??
      (id === 'rentalIncome.cca.classes' ||
      /\.(children|foreign|travellers|slips|additionalProperties|dispositions)$/.test(id)
        ? 0
        : 1);
    counts[id] = n + (op === 'add' ? 1 : -1);
    if (
      op === 'remove' &&
      ['dependentChildren', 'benefits.children'].includes(id) &&
      Math.max(counts.dependentChildren || 0, counts['benefits.children'] || 0) < n
    )
      delete displayNames['child' + (n - 1)];
    childrenShown[id] = Math.max(0, counts[id] - 1);
    if (op === 'remove')
      for (const source of [values, counts])
        for (const key of Object.keys(source))
          if (key.startsWith(id + '.' + (n - 1) + '.') || key.startsWith('point.' + id + '.' + (n - 1) + '.'))
            delete source[key];
    draw();
    const first = app.querySelector('[name^="' + id + '.' + (op === 'add' ? n : n - 2) + '."]');
    if (!first && parts.length) revealPart(app.querySelector('[data-go="add:' + id + '"]'));
    if (!first) app.querySelector('[data-go="add:' + id + '"]')?.focus();
    if (first) {
      revealPart(first);
      for (let p = first.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
      first.focus();
    }
    return;
  }
  if (op === 'try' || op === 'open') {
    reset(id);
    direct = op === 'open';
    if (direct) for (const key of selected) progress[key] = 'Done';
    return go(direct ? 'result' : 'about');
  }
  if (op === 'samples' || op === '0') {
    reset();
    return go(op);
  }
  if (op === 'clear' || op === 'keep') {
    const box = app.querySelector('.clear .notice');
    box.hidden = op === 'keep';
    const target = app.querySelector(box.hidden ? '[data-go=clear]' : '[data-go=keep]');
    target.focus();
    target.scrollIntoView({ block: 'center' });
    return;
  }
  if (op === 'erase') {
    if (forgetDraft()) {
      reset();
      saveHere = true;
      go('0');
    }
    return;
  }
  if (op === '1') {
    reset();
    if (saved) {
      readDraft();
      return draw();
    }
    return go('about');
  }
  if (op === 'retry' || (op === 'back' && stop)) {
    stop = '';
    return draw();
  }
  if (op === 'back') {
    if (parts.length && currentPart > 0) return showPart(currentPart - 1, true);
    if (editing) {
      editing = false;
      return go('review');
    }
    if ((page === 'result' && direct) || (page === 'about' && sample)) {
      reset();
      return go('samples');
    }
    return go(path[i - 1] || '0', true);
  }
  if (op === 'later') {
    progress[page] = 'In progress';
    const target = editing ? 'review' : path[i + 1];
    editing = false;
    return go(target);
  }
  if (op === 'next') {
    if (page === 'review' && unfinished().length) {
      editing = true;
      return go(unfinished()[0]);
    }
    errors = {};
    stop = validate() || '';
    if (stop || Object.keys(errors).length) return draw();
    if (parts.length) {
      const from = currentPart;
      if (page !== 'scope') draw();
      if (from < parts.length - 1) return showPart(from + 1, true);
    }
    if (selected.has(page) || ['scope', 'about', 'year'].includes(page)) progress[page] = 'Done';
    if (editing) {
      editing = false;
      return go('review');
    }
    if (page === 'review' && !sample) {
      reset();
      return go('samples');
    }
    return go(path[i + 1]);
  }
});
app.addEventListener('submit', (e) => e.preventDefault());
app.addEventListener('input', ({ target: t }) => {
  if (t.id === 'saveHere') {
    saveHere = t.checked;
    if (!saveHere) forgetDraft();
    return;
  }
  if (selected.has(page) || ['scope', 'about', 'year'].includes(page)) progress[page] = 'In progress';
  if (t.dataset.person) return updateName(t.dataset.person, t.value);
  if (t.type === 'search') return updatePicker();
  if (['pick', 'year', 'suggest'].includes(t.dataset.kind)) return chooseTopic(t);
  if (t.dataset.kind === 'topic') {
    delete values.pickedAll;
    const all = document.getElementById('pickedAll');
    if (all) all.checked = false;
  }
  if (t.name === 'province') {
    values.province = t.value;
    errors = {};
    return draw('province');
  }
  if (t.name === 'maritalStatus' || t.name === 'childrenAtHome') {
    const next = new Set(selected);
    if (t.name === 'maritalStatus') {
      if (['commonLaw', 'married'].includes(t.value)) next.add('partner');
      else for (const id of partnerTopics) next.delete(id);
    } else if (t.value === 'true') next.add('dependentChildren');
    else next.delete('dependentChildren');
    return changeSelection(next, t, () => {
      values[t.name] = t.value;
    });
  }
  if (page === 'farmCca' && selected.has('farmLandSales')) progress.farmLandSales = 'In progress';
  if (t.name || t.id) values[t.name || t.id] = t.type === 'checkbox' ? String(t.checked) : t.value;
  if (page === 'farmCca' && t.name?.endsWith('.class') && soldBuildings().length) selected.add('farmLandSales');
  if (conditions.length && app.querySelector('[data-condition]')) updateConditions();
  if (t.dataset.confirm || conditions.length) syncConfirmations();
});
app.addEventListener('change', ({ target: t }) => {
  if (t.dataset.confirm && ['benefits', 'foreignPensions'].includes(page)) return draw(t.id);
  if (
    t.name &&
    ((page === 'foreignPensions' && /\.(amount|country|exemptAmount)$/.test(t.name)) ||
      t.name.startsWith('transfer.') ||
      (claimScreens[page] && (t.type === 'select-one' || t.type === 'radio')) ||
      (page === 't5013Slips' && t.name.endsWith('.box002')) ||
      (page === 't5Slips' && /\.box1[56]$/.test(t.name)) ||
      /\.(earlierOnly|ownershipPercent|coOwnerExpenses|spousal|type|housingUnit|held365Days|yearAcquired|yearTransferred|joint|hasPropertyAtYearEnd|partMonths|method|commissionMethod|stable|ccb|cgeb|cgebPartner|claimPartnerAmount|role|kind|class|passenger|vehicle|year|openingUcc|days|claim|openedFirstIn2025|birthYear|birthMonth|box018)$/.test(
        t.name,
      ))
  )
    draw(t.id);
});
let closed = [];
window.addEventListener('beforeprint', () => {
  if (document.getElementById('full')?.checked) {
    document.body.classList.add('full');
    closed = [...app.querySelectorAll('details:not([open])')];
    closed.forEach((el) => (el.open = true));
  }
});
window.addEventListener('afterprint', () => {
  closed.forEach((el) => (el.open = false));
  document.body.classList.remove('full');
});
reset();
if ('localStorage' in window) readDraft();
try {
  draw();
} catch (error) {
  if (!saved) throw error;
  reset();
  page = '0';
  saveHere = false;
  draftWarning = 'This saved copy does not fit this version. Clear it to start again.';
  draw();
}
for (const event of ['input', 'click', 'change']) document.addEventListener(event, storeDraft);
