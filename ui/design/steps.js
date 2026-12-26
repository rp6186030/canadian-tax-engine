'use strict';
// Keep each control mounted. A hidden step is still part of the same answer.
// Only data-condition hides a statement that no longer applies.
const panel = (title, body) => (body ? '<div data-panel="' + escapeText(title) + '">' + body + '</div>' : '');
let currentPart = 0,
  parts = [];
function showPart(index, focus = false) {
  if (!parts.length) {
    currentPart = 0;
    return;
  }
  currentPart = Math.max(0, Math.min(parts.length - 1, index));
  const active = parts[currentPart];
  for (const step of parts) step.hidden = step !== active;
  const title = app.querySelector('h1');
  title.textContent = active.dataset.panel.replace(/^Child (\d+) · /, (_, n) => childLabel(n - 1) + ' · ');
  const numbered = /^(Rental|Property|Parcel|Pension|Group|Child) (\d+) · /;
  const group = numbered.exec(active.dataset.panel);
  let label = steps[page],
    siblings = parts;
  if (group) {
    const [, kind, n] = group;
    const related = parts.filter((el) => numbered.exec(el.dataset.panel)?.[1] === kind);
    const count = new Set(related.map((el) => el.dataset.panel.split(' · ')[0])).size;
    siblings = related.filter((el) => el.dataset.panel.startsWith(group[0]));
    label =
      (kind === 'Rental' ? 'Property' : kind === 'Child' ? childLabel(n - 1) : kind) +
      (kind === 'Child' ? '' : ' ' + n) +
      ' of ' +
      count;
  } else {
    siblings = parts.filter((el) => !numbered.test(el.dataset.panel));
  }
  document.getElementById('part-count').textContent =
    label + ' · Step ' + (siblings.indexOf(active) + 1) + ' of ' + siblings.length;
  if (editing)
    app.querySelector('[data-go=next]').textContent =
      currentPart === parts.length - 1 ? 'Back to review →' : 'Continue →';
  document.title = steps[page] + ' · BrightTax';
  if (focus) {
    window.scrollTo(0, 0);
    title.focus({ preventScroll: true });
  }
}
function revealPart(el) {
  const index = parts.indexOf(el?.closest('[data-panel]'));
  if (index >= 0) showPart(index);
}
function prepareParts() {
  parts = Array.from(app.querySelectorAll('[data-panel]'));
  if (!parts.length) {
    currentPart = 0;
    return;
  }
  const marker = document.createElement('div');
  marker.id = 'part-count';
  marker.className = 'kicker';
  app.querySelector('h1').before(marker);
  showPart(currentPart);
}
const tri = ['yes', 'no', 'unsure'];
function pensionEntry() {
  const q = (k) => prompts.foreignPensions['FOREIGN_PENSION_QUESTIONS.' + k];
  return Array.from({ length: counts.foreignPensions || 1 }, (_, i) => {
    const path = 'foreignPensions.' + i + '.',
      get = (k) => values[path + k];
    const ask = (k, type) => field(path + k, '', type, q(k));
    const title = 'Pension ' + (i + 1) + ' · ';
    const us = get('country')?.toUpperCase() === 'USA' && get('kind') === 'socialSecurity';
    const foreignTax = [
      ['t3Slips', 'box34'],
      ['t5Slips', 'box16'],
      ['foreignIncome', 'taxPaid'],
    ].some(
      ([id, key]) =>
        selected.has(id) &&
        Object.keys(values).some(
          (k) =>
            k.startsWith(id + '.') &&
            k.endsWith('.' + key) &&
            entered(k) &&
            values[k.slice(0, -key.length) + (id === 'foreignIncome' ? 'country' : 'foreignCountry')] ===
              get('country'),
        ),
    );
    const last = i === (counts.foreignPensions || 1) - 1;
    const controls = last
      ? (i ? btn('Remove pension', 'remove:foreignPensions') : '') +
        btn('+ Add pension', 'add:foreignPensions', 'outline')
      : '';
    const active = entered(path + 'amount') && get('country') && get('kind');
    const confirmed = active && get('meetsConditions') === 'true';
    let body = panel(
      title + 'Country and payments',
      ask('country', 'string') +
        ask('kind', fields.foreignPensions.repeat.kind) +
        ask('amount', 'money') +
        (active ? '' : controls),
    );
    if (active)
      body += panel(title + 'Payment conditions', ask('meetsConditions', 'boolean') + (confirmed ? '' : controls));
    if (confirmed) {
      const source = foreignTax && get('exemptAmount') && Number(get('exemptAmount')) < Number(get('amount'));
      body += panel(
        title + (us ? 'U.S. Social Security' : 'Tax treaty'),
        (us
          ? ask('longTerm', tri)
          : ask('exemptAmount', 'money') +
            btn('Unsure', 'pensionHelp') +
            (source ? ask('sourceExempt', tri) : '')) + controls,
      );
    }
    return body;
  }).join('');
}
function parcelEntry() {
  const p = prompts.farmLandSales;
  const count = counts.farmLandSales || 1;
  let body = '',
    qualified = false;
  for (let i = 0; i < count; i++) {
    const path = 'farmLandSales.' + i + '.',
      title = 'Parcel ' + (i + 1) + ' · ';
    const ask = (key, type) => field(path + key, '', type, p['farmLandQuestions.' + key]);
    body += panel(
      title + 'The sale',
      instructions(p['farmLandQuestions.sales'], 'What to include') +
        ask('yearAcquired', 'number') +
        ['proceeds', 'adjustedCostBase', 'outlaysAndExpenses'].map((k) => ask(k, 'money')).join('') +
        btn(
          values[path + 'loss'] === 'true' ? 'Remove loss check' : 'Add the check for a sale at a loss',
          'loss:' + path,
          'outline',
        ) +
        (i && i === count - 1 ? btn('Remove parcel', 'remove:farmLandSales') : ''),
    );
    body += checkPanels(
      title + 'Sale conditions',
      path + 'meetsConditions',
      values[path + 'loss'] === 'true' ? p.farmLandLoss : p.farmLandConditions,
    );
    body += panel(
      title + 'How the land was used',
      ask('use', fields.farmLandSales.repeat.use) +
        ask('qualified', tri) +
        (i === count - 1 ? btn('+ Add parcel', 'add:farmLandSales', 'outline') : ''),
    );
    qualified ||= values[path + 'qualified'] === 'yes' && values[path + 'loss'] !== 'true';
  }
  if (!qualified) return body;
  const q = (k) => p['deductionQuestions.' + k],
    prefix = 'capitalGainsDeduction.',
    h = prefix + 'history.';
  body += panel('Earlier deductions', field(prefix + 'history', '', tri, q('history')));
  if (values[prefix + 'history'] === 'yes') {
    body += panel(
      'Earlier investments',
      instructions(q('amounts'), 'Earlier amounts') +
        wording(h, q('investment')) +
        field(h + 'investmentExpenses', 'T936 line 15 · Investment expenses', 'money') +
        field(h + 'investmentIncome', 'T936 line 20 · Investment income', 'money'),
    );
    body += panel(
      'Earlier gains',
      wording(h, q('gains')) +
        preview.earlierGains
          .map((key, i) =>
            field(h + key, 'T657 line ' + (i + 1) + ' · ' + key.slice(5).replace('To', ' to '), 'money'),
          )
          .join(''),
    );
    body += panel(
      'Losses and past claims',
      ['loss1985', 'businessInvestmentLosses', 'netCapitalLosses', 'deductions']
        .map((k) => field(h + k, '', 'money', q(k)))
        .join(''),
    );
  }
  return (
    body +
    panel(
      'The claim',
      field(prefix + 'claimed', '', 'money', q('claimed')) +
        whenEntered(
          () => !values[prefix + 'claimed'] || entered(prefix + 'claimed'),
          field(prefix + 'meetsConditions', '', 'boolean', q('meetsConditions')),
        ),
    )
  );
}
function stepStop() {
  const reasons = preview.entryStops;
  for (const el of parts[currentPart]?.querySelectorAll('[name],[data-answer]') || []) {
    if (el.closest('[data-condition][hidden]')) continue;
    const path = el.name || el.dataset.answer,
      v = values[path],
      key = path.split('.').at(-1);
    if (
      el.dataset.answer &&
      parts.slice(currentPart + 1).some((node) => node.querySelector('[data-answer="' + path + '"]'))
    )
      continue;
    if (page === 'foreignPensions') {
      if (key === 'meetsConditions' && v === 'false') return reasons.FOREIGN_PENSION_CONDITIONS;
      if (v === 'unsure')
        return reasons[key === 'longTerm' ? 'US_SOCIAL_SECURITY_HISTORY' : 'FOREIGN_PENSION_SOURCE'];
    }
    if (page === 'farmLandSales') {
      if (key === 'meetsConditions' && v === 'false')
        return reasons[path.startsWith('farmLand') ? 'FARM_LAND_CONDITIONS' : 'FARM_LAND_DEDUCTION'];
      if (v === 'unsure' && key !== 'history')
        return reasons[key === 'use' ? 'FARM_LAND_USE' : 'FARM_LAND_QUALIFICATION'];
      if (key === 'claimed' && values['capitalGainsDeduction.history'] === 'unsure' && (!v || entered(path)))
        return reasons.FARM_LAND_HISTORY;
    }
  }
}

// Leave the original indexes in checkbox IDs when another cost is added or removed.
function statementChunks(path, plan) {
  const chunks = [];
  let group = [],
    length = 0;
  for (const [index, part] of plan.parts.entries()) {
    const [text, check, section] = part;
    if (section && !sectionApplies(path, section)) continue;
    if (
      group.length &&
      (check || plan.key === 'INVESTMENT_EXPENSES_QUESTION') &&
      (group.length >= 9 || length + text.length > 760)
    ) {
      chunks.push(group);
      group = [];
      length = 0;
    }
    group.push([text, check, section, index]);
    length += text.length;
  }
  if (group.length) chunks.push(group);
  return chunks;
}
function checkPanels(title, path, text, tail = '') {
  const plan = confirmationByText.get(text);
  const groups = statementChunks(path, plan);
  return groups
    .map((parts, i) =>
      panel(
        title + (groups.length > 1 ? ' · ' + (i + 1) + ' of ' + groups.length : ''),
        '<fieldset class="confirmation" data-answer="' +
          path +
          '"><legend>' +
          escapeText(plan.lead) +
          '</legend>' +
          (parts.some(([, check]) => check) ? '<p class="answer-hint">' + answerHint + '</p>' : '') +
          statementRows(path, { ...plan, parts }) +
          '</fieldset>' +
          (i === groups.length - 1 ? tail : ''),
      ),
    )
    .join('');
}
function rowsFor(prefix, type, keys) {
  return keys.map((k) => renderFields(prefix + '.' + k, type[k])).join('');
}
function rentalSteps() {
  const p = prompts.rentalIncome;
  const count = counts['rentalIncome.additionalProperties'] || 0;
  let body = '';
  for (let i = 0; i <= count; i++) {
    const path = i ? 'rentalIncome.additionalProperties.' + (i - 1) : 'rentalIncome';
    const title = count ? 'Rental ' + (i + 1) + ' · ' : '';
    const group = (keys) => rowsFor(path, fields.rentalIncome, keys);
    const costs = (keys) => rowsFor(path + '.expenses', fields.rentalIncome.expenses, keys);
    const order = preview.order['rentalIncome.expenses'];
    const end = i === count;
    body += panel(
      title + 'Rent and ownership',
      group(['grossRents', 'otherIncome', 'ownershipPercent', 'coOwnerExpenses']) +
        (end
          ? (i ? btn('Remove rental', 'remove:rentalIncome.additionalProperties') : '') +
            btn('+ Add another ownership group', 'add:rentalIncome.additionalProperties', 'outline')
          : ''),
    );
    body += panel(title + 'Operating expenses', costs(order.slice(0, 6)));
    body += panel(title + 'Other rental expenses', costs(order.slice(6)) + group(['personalPortion']));
    body += checkPanels(
      title + 'Rental conditions',
      path + '.meetsConditions',
      promptFor(path + '.meetsConditions'),
    );
  }
  const prefix = 'rentalIncome.cca';
  const active = counts[prefix + '.classes'] > 0;
  const charges = Object.keys(values).some(
    (k) =>
      k.startsWith('rentalIncome.') && /\.(coOwnerExpenses|interestAndBankCharges|other)$/.test(k) && entered(k),
  );
  body += panel(
    'Rental sales and depreciation',
    (charges ? renderFields('rentalIncome.minimumTaxCarryingCharges', 'money') : '') +
      instructions(p.omitRentalCca, 'Depreciation rules') +
      (active
        ? btn('+ Add another class', 'add:' + prefix + '.classes', 'outline')
        : btn('+ Add a sale or depreciation class', 'add:' + prefix + '.classes', 'outline')),
  );
  if (active) body += equipmentSteps(prefix, true);
  return body;
}
function equipmentSteps(prefix, rental = false) {
  const schema = rental ? fields.rentalIncome.cca : fields[page],
    classes = prefix + '.classes';
  const count = counts[classes] ?? (rental ? 0 : 1);
  let body = '';
  for (let i = 0; i < count; i++) {
    const at = classes + '.' + i,
      type = schema.classes.repeat,
      group = (keys) => rowsFor(at, type, keys);
    const title = count > 1 ? 'Group ' + (i + 1) + ' · ' : '';
    const last = i === count - 1;
    const intro = rental
      ? ''
      : i === 0
        ? renderFields(prefix + '.days', 'number') +
          detail('Equipment instructions', paragraphs(prompts[page].businessSaleHelp || prompts[page].farmCcaHelp))
        : '';
    const help = values[at + '.class'] ? 'rentalCcaFieldHelp.' + values[at + '.class'] + '.' : '';
    const tips =
      rental && help
        ? Object.entries(prompts.rentalIncome)
            .filter(([key]) => key.startsWith(help))
            .map(([key, text]) => detail(pretty(key.split('.').at(-1)), paragraphs(text)))
            .join('')
        : '';
    const sales = at + '.dispositions',
      number = counts[sales] || 0;
    body += panel(
      title + (rental ? 'Rental property class' : 'Equipment class'),
      intro +
        group(['class']) +
        tips +
        group(['openingUcc', 'additions']) +
        btn('+ Add sale', 'add:' + sales, 'outline') +
        (last && (rental || i) ? btn('Remove class', 'remove:' + classes) : ''),
    );
    for (let j = 0; j < number; j++) {
      const sale = sales + '.' + j;
      body += salePanels(
        sale,
        title + 'Sale ' + (j + 1),
        rental,
        values[at + '.class'],
        j === number - 1 ? btn('Remove sale', 'remove:' + sales) : '',
      );
    }
    body += panel(
      title + 'Year-end amounts',
      group(['hasPropertyAtYearEnd', ...(rental ? ['rentalGroup', 'classCapitalCost'] : []), 'claim']) +
        (last
          ? (rental ? renderFields(prefix + '.landAdditions', 'money') : '') +
            btn('+ Add class', 'add:' + classes, 'outline')
          : ''),
    );
  }
  return (
    body +
    checkPanels('Depreciation conditions', prefix + '.meetsConditions', promptFor(prefix + '.meetsConditions'))
  );
}
function businessSteps() {
  const group = (keys) => rowsFor(page, fields[page], keys);
  let body = panel(
    'Business income',
    group(['kind', 'commissionMethod', 't4aReportedEarlier', 'sales', 'otherIncome']),
  );
  if (applicable('selfEmployment.expenses')) {
    const keys = preview.order['selfEmployment.expenses'];
    body += panel(
      'Cost of goods sold',
      group(['goodsSold']) + rowsFor(page + '.expenses', fields[page].expenses, keys.slice(0, 5)),
    );
    body += panel('Operating expenses', rowsFor(page + '.expenses', fields[page].expenses, keys.slice(5, 12)));
    body += panel(
      'Other business costs',
      rowsFor(page + '.expenses', fields[page].expenses, keys.slice(12)) + group(['homeOffice']),
    );
  }
  return (
    body + checkPanels('Business conditions', page + '.meetsConditions', promptFor(page + '.meetsConditions'))
  );
}

function benefitChildren() {
  const name = 'benefits.children';
  if (!applicable(name)) return '';
  const n = counts[name] || 0,
    add = btn('+ Add child', 'add:' + name, 'outline');
  if (!n) return panel('Children for benefits', add);
  return Array.from({ length: n }, (_, i) => {
    const at = name + '.' + i;
    const row = (keys) => rowsFor(at, fields.benefits.children.repeat, keys);
    const title = 'Child ' + (i + 1) + ' · ';
    return (
      panel(
        title + 'Birth and custody',
        nameField('child' + i, 'First name') +
          row(['birthYear', 'birthMonth', 'sharedCustody', 'birthdayOnFirst']) +
          (i === n - 1 ? btn('Remove child', 'remove:' + name) + add : ''),
      ) +
      panel(title + 'Child benefit', row(['ccb', 'disabilityTaxCredit'])) +
      panel(title + 'Groceries benefit', row(['cgeb']))
    );
  }).join('');
}

function t5Steps() {
  const count = counts.t5Slips || 1;
  let body = '';
  for (let i = 0; i < count; i++) {
    const at = 't5Slips.' + i,
      title = 'T5 ' + (i + 1) + ' · ';
    const group = (keys) => rowsFor(at, fields.t5Slips.repeat, keys);
    const last = i === count - 1;
    body += panel(
      title + 'Interest and dividends',
      group(['joint', 'box10', 'box11', 'box12', 'box13', 'box14', 'box24', 'box25', 'box26']),
    );
    const foreign = entered(at + '.box15') || entered(at + '.box16');
    body += panel(
      title + 'Other income',
      group(['box15', 'box16', 'box17', 'box18', 'box19', 'box30']) +
        (foreign ? group(['foreignCountry', 'treatyExempt']) : ''),
    );
    body += panel(
      title + 'Slip details',
      group(['box21', 'box23', 'box27', 'hasOtherBoxesOrCodes']) +
        (last
          ? (i ? btn('Remove slip', 'remove:t5Slips') : '') + btn('+ Add slip', 'add:t5Slips', 'outline')
          : ''),
    );
  }
  if (!selected.has('foreignIncome')) {
    if (slipAmount('t5Slips', 'box15') || slipAmount('t5Slips', 'box16'))
      body += panel(
        'Foreign income',
        field('foreignIncomeConditions', '', 'boolean', prompts.foreignIncome.FOREIGN_INCOME_QUESTION),
      );
    if (slipAmount('t5Slips', 'box16'))
      body += panel(
        'Foreign tax',
        field('foreignTaxConditions', '', 'boolean', prompts.foreignIncome.FOREIGN_TAX_QUESTION),
      );
  }
  return body;
}
