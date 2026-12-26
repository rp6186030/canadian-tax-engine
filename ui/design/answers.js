'use strict';
// Only generator-reviewed statements can become answers. Scope questions are
// any-of questions, so their examples stay together above a single Yes or No.
const confirmationByText = new Map();
for (const [screen, plans] of Object.entries(preview.confirmations)) {
  for (const [key, plan] of Object.entries(plans)) {
    confirmationByText.set(preview.prompts[screen][key], { ...plan, key });
  }
}
const seenAnswers = new Set();
const answerHint = 'Tick every statement for Yes. Leave any unticked for No.';
function sectionApplies(path, section) {
  const prefix = path.slice(0, path.lastIndexOf('.') + 1);
  if (typeof section === 'string' && section.startsWith('partnership:'))
    return partnershipChecks().has(section.slice(12));
  if (typeof section === 'string' && section.startsWith('building:')) return buildingApplies(section.slice(9));
  if (section === 'foreignReceived')
    return (
      values['pensionSplit.role'] === 'receiving' &&
      ['foreignIncome', 't3Slips', 't5Slips'].some((key) => selected.has(key))
    );
  if (section === 'foreignSplit')
    return selected.has('foreignPensions') || values['pensionSplit.role'] === 'receiving';
  if (typeof section === 'string' && section.startsWith('class:')) {
    const classes = prefix + 'classes';
    if (section === 'class:land') return entered(prefix + 'landAdditions');
    return Array.from({ length: counts[classes] ?? 1 }, (_, i) => classes + '.' + i + '.').some((at) => {
      const number = values[at + 'class'],
        equipment = ['8', '12'].includes(number);
      const bought = entered(at + 'additions'),
        sold = !!counts[at + 'dispositions'],
        empty = values[at + 'hasPropertyAtYearEnd'] === 'false';
      const open = entered(at + 'openingUcc');
      if (!open && !bought && !sold) return false;
      switch (section.slice(6)) {
        case 'opening':
          return open;
        case 'purchase':
          return bought;
        case 'buildingPurchase':
          return bought && !equipment;
        case 'equipmentPurchase':
          return bought && equipment;
        case 'equipment':
          return equipment;
        case 'retained':
          return !sold;
        case 'buildingClaim':
          return !equipment && (!sold || !empty) && (!values[at + 'claim'] || entered(at + 'claim'));
        case 'soldPurchase':
          return sold && empty && bought;
        case 'empty':
          return sold && empty;
        default:
          return bought && section === 'class:purchase' + number;
      }
    });
  }
  if (Array.isArray(section))
    return section.some((key) =>
      key.startsWith('box020.')
        ? slipAmount('t4aSlips', 'box020') && key.endsWith(values['selfEmployment.commissionMethod'] || 'accrual')
        : key === 'box048'
          ? slipAmount('t4aSlips', key)
          : populated(prefix + key) &&
            Object.keys(values).some(
              (id) => (id === prefix + key || id.startsWith(prefix + key + '.')) && entered(id),
            ),
    );
  const sk = values[prefix + 'saskatchewanAmount'];
  const provincial = ['caregiver', 'infirmDependant'].includes(sk);
  const federal = values[prefix + 'federalCaregiver'] === 'true';
  switch (section) {
    case 'caregiverAmount':
      return values[prefix + section] === 'true';
    case 'transfer':
      return populated(prefix + section);
    case 'federalCaregiver':
      return federal;
    case 'care':
      return provincial || federal;
    case 'saskatchewanAmount':
      return provincial;
    case 'caregiver':
    case 'infirmDependant':
      return sk === section;
    case 'medicalExpenses':
    case 'tuitionTransferred':
      return Object.keys(values).some(
        (key) => key.startsWith('otherDependants.') && key.endsWith('.' + section) && entered(key),
      );
    case 'expenses':
      return Object.keys(fields.rentalIncome.expenses).some((k) => entered(prefix + 'expenses.' + k));
    default:
      return entered(prefix + section);
  }
}
function statementRows(path, plan) {
  const prefix = 'point.' + path + '.' + plan.key.replace(/[^a-zA-Z0-9.]/g, '-') + '.';
  return (
    '<div class="conditions">' +
    plan.parts
      .map(([sentence, check, section], i) => {
        const show = (html) => (section ? whenEntered(() => sectionApplies(path, section), html) : html);
        if (!check) return show('<p>' + escapeText(sentence) + '</p>');
        const id = prefix + (plan.parts[i][3] ?? i);
        const checked =
          values[id] ?? String(sample && !seenAnswers.has(path) && ['yes', 'true'].includes(values[path]));
        return show(
          '<label class="check"><input type="checkbox" data-confirm="' +
            path +
            '" id="' +
            id +
            '" ' +
            (checked === 'true' ? 'checked' : '') +
            '>' +
            escapeText(sentence) +
            '</label>',
        );
      })
      .join('') +
    '</div>'
  );
}
function confirmationControl(path, plan, type) {
  const { lead, key } = plan;
  const title = lead.replace(
    /Choose Yes, No or Unsure\. ?|Skip (?:any claim|groups|any group|statements) [^.]+\. ?/,
    '',
  );
  let body = statementRows(path, plan);
  if (key === 'EMPLOYMENT_EXPENSES_QUESTION') {
    for (const [name, group] of Object.entries(preview.confirmations.employmentExpenses)) {
      if (!name.startsWith('EMPLOYMENT_EXPENSE_GROUPS.')) continue;
      used.add(prompts.employmentExpenses[name]);
      const title = name.split('.')[1];
      const costs = preview.employmentCosts[title];
      const html = '<h3>' + escapeText(title) + '</h3>' + statementRows(path, { ...group, key: name });
      if (costs)
        body += whenEntered(
          () =>
            costs.some((k) =>
              Object.keys(values).some(
                (id) =>
                  (id === 'employmentExpenses.' + k || id.startsWith('employmentExpenses.' + k + '.')) &&
                  entered(id),
              ),
            ),
          html,
        );
      else if (values['employmentExpenses.method'] === 'commission') body += html;
    }
  }
  const choices = Array.isArray(type) ? type.filter((v) => ['unsure', 'skip'].includes(v)) : [];
  const alternate = choices.includes(values[path]);
  const actions = alternate
    ? btn('Review statements', 'resume:' + path)
    : choices.map((v) => btn(pretty(v), v + ':' + path)).join(' ');
  const farm = path === 'farming.meetsConditions';
  return (
    '<fieldset class="confirmation" data-answer="' +
    path +
    '" data-style="' +
    (Array.isArray(type) && type.includes('yes') ? 'words' : 'boolean') +
    '"><legend>' +
    escapeText(title) +
    '</legend>' +
    (alternate ? '<p>' + pretty(values[path]) + '</p>' : '<p class="answer-hint">' + answerHint + '</p>' + body) +
    actions +
    (farm ? '<div id="farm-open" aria-live="polite"></div>' : '') +
    '</fieldset>'
  );
}
function syncConfirmations() {
  for (const group of app.querySelectorAll('[data-answer]')) {
    const path = group.dataset.answer;
    const inputs = [];
    for (const el of app.querySelectorAll('[data-confirm="' + path + '"]')) {
      if (!el.closest('[data-condition][hidden]')) inputs.push(el);
      else if (!seenAnswers.has(path)) el.checked = false;
    }
    seenAnswers.add(path);
    if (!inputs.length) {
      if (group.querySelector('[data-confirm]')) values[path] = 'false';
      continue;
    }
    const open = inputs.filter((el) => !el.checked);
    for (const el of inputs) values[el.id] = String(el.checked);
    values[path] = group.dataset.style === 'words' ? (open.length ? 'no' : 'yes') : String(!open.length);
    if (path === 'farming.meetsConditions') {
      const links = open.map((el) => {
        const label = el.labels[0].textContent;
        return (
          '<li>' +
          btn(
            escapeText(label.length > 78 ? label.slice(0, 75).replace(/\s+\S*$/, '') + '…' : label),
            'focus:' + el.id,
          ) +
          '</li>'
        );
      });
      document.getElementById('farm-open').innerHTML = links.length
        ? '<strong>Still to check (' + links.length + ')</strong><ul>' + links.join('') + '</ul>'
        : '<strong>All farm statements checked.</strong>';
    }
  }
}
