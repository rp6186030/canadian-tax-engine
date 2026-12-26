'use strict';
// Keep conditional instructions beside the entry without replacing the focused input.
const conditions = [];
function whenEntered(test, body) {
  const id = conditions.push(test) - 1;
  return '<div data-condition="' + id + '" ' + (test() ? '' : 'hidden') + '>' + body + '</div>';
}
function updateConditions() {
  for (const el of app.querySelectorAll('[data-condition]')) el.hidden = !conditions[el.dataset.condition]();
}
const entered = (path) => hasAmount(values[path]);
const slipAmount = (id, box) =>
  selected.has(id) &&
  Object.keys(values).some((k) => k.startsWith(id + '.') && k.endsWith('.' + box) && entered(k));
const paragraphs = (text) =>
  text
    .split('\n')
    .map((s) => '<p>' + escapeText(s.replace(/^- /, '')) + '</p>')
    .join('');
function instructions(text, title) {
  const [lead, ...notes] = text.split('\n');
  return '<p>' + escapeText(lead) + '</p>' + (notes.length ? detail(title, paragraphs(notes.join('\n'))) : '');
}
function cards(path, label, render, min = 0) {
  const count = counts[path] ?? min;
  return (
    Array.from(
      { length: count },
      (_, i) =>
        '<section class="claim-card"><div class="row"><h3>' +
        label +
        ' ' +
        (i + 1) +
        '</h3>' +
        (i === count - 1 && count > min ? btn('Remove', 'remove:' + path) : '') +
        '</div>' +
        render(path + '.' + i) +
        '</section>',
    ).join('') + btn('+ Add ' + (label.startsWith('T4') ? label : label.toLowerCase()), 'add:' + path, 'outline')
  );
}
function northernEntry() {
  const q = (key) => prompts.northernResidents['NORTHERN_QUESTIONS.' + key];
  const ask = (key) => field('northernResidents.' + key, '', 'boolean', q(key));
  const [lead, ...rules] = q('qualifies').split('\n');
  let body =
    paragraphs(rules[0]) +
    detail('Which absences and work sites count?', paragraphs(rules.slice(1, -1).join('\n'))) +
    field('northernResidents.qualifies', '', 'boolean', lead + '\n' + rules.at(-1));
  if (values['northernResidents.qualifies'] !== 'true') return body;
  let pages = panel('Northern residence', body);
  body = instructions(q('days'), 'Which days count?');
  for (const zone of ['A', 'B']) {
    body +=
      '<h3>Zone ' +
      zone +
      (zone === 'A' ? ' · Northern' : ' · Intermediate') +
      '</h3><div class="grid">' +
      field('northernResidents.days' + zone, 'Basic days', 'number') +
      field('northernResidents.additionalDays' + zone, 'Additional days', 'number') +
      '</div>';
  }
  body += whenEntered(
    () => entered('northernResidents.additionalDaysA') || entered('northernResidents.additionalDaysB'),
    ask('additionalEligible'),
  );
  if (slipAmount('t4Slips', 'box31') || slipAmount('t4aSlips', 'box124')) {
    body += whenEntered(
      () => entered('northernResidents.daysA') || entered('northernResidents.daysB'),
      '<h2>Board and lodging</h2>' +
        instructions(q('board'), 'Which benefits reduce my claim?') +
        '<div class="grid">' +
        field('northernResidents.board.zoneA', 'Zone A', 'money') +
        field('northernResidents.board.zoneB', 'Zone B', 'money') +
        '</div>',
    );
  } else body += detail('Board and lodging · T4 box 31 or T4A box 124', paragraphs(q('board')));
  pages += panel('Zones and days', body);
  body = '';
  const list = 'northernResidents.travellers';
  const person = fields.northernResidents.travellers.repeat;
  const travel = slipAmount('t4Slips', 'box32') || slipAmount('t4aSlips', 'box028');
  const trips = [];
  body += '<h2>Travel</h2><p>' + escapeText(q('person').split('\n')[1].slice(2)) + '</p>';
  if (counts[list]) body += instructions(q('person').replace(/\n- [^\n]+/, ''), 'Who can I include?');
  body += cards(list, 'Traveller', (path) => {
    const choices = person.person.filter(
      (k) =>
        (k !== 'partner' || couple()) &&
        (!['you', 'partner'].includes(k) ||
          !Object.entries(values).some(
            ([id, v]) => id.startsWith(list + '.') && id.endsWith('.person') && id !== path + '.person' && v === k,
          )),
    );
    const method = q('method').split('\n');
    const benefitQuestion = Array.from(sentences.segment(method[1])).at(-1).segment;
    method[1] = method[1].slice(0, -benefitQuestion.length);
    return (
      field(path + '.person', 'Traveller', choices) +
      instructions(method.join('\n'), 'Sharing travel claims') +
      field(path + '.method', 'Travel amount', travel ? person.method : ['standard']) +
      field(path + '.othersStandard', 'Standard amount used by others', 'money') +
      field(path + '.othersUsedBenefit', benefitQuestion, 'boolean') +
      field(path + '.othersNonMedicalTrips', 'Non-medical trips claimed by others', 'number') +
      cards(
        path + '.trips',
        'Trip',
        (at) => {
          trips.push({ path, at });
          return (
            instructions(q('trip'), 'What goes in columns 3 to 5?') +
            field(at + '.zone', 'Starting zone', person.trips.repeat.zone) +
            field(at + '.medical', 'Medical trip', 'boolean') +
            (values[at + '.medical'] === 'true' ? instructions(q('attendant'), 'Costs for an attendant') : '') +
            field(
              at + '.amount',
              values[path + '.method'] === 'benefit' ? '3 · Taxable benefit' : '3 · Share of standard amount',
              'money',
            ) +
            field(at + '.expenses', '4 · Travel costs and assistance', 'money') +
            field(at + '.airfare', '5 · Lowest return airfare', 'money')
          );
        },
        1,
      )
    );
  });
  const active = ({ at }) => ['amount', 'expenses', 'airfare'].some((key) => entered(at + '.' + key));
  if (trips.length)
    body +=
      whenEntered(() => trips.some(active), ask('travelEligible')) +
      whenEntered(
        () => trips.some((t) => active(t) && values[t.path + '.method'] === 'benefit'),
        ask('benefitsEligible'),
      ) +
      whenEntered(
        () => trips.some((t) => active(t) && values[t.at + '.medical'] === 'true'),
        ask('noMedicalOverlap'),
      );
  return pages + panel('Travel claims', body);
}
function farmEntry() {
  const p = prompts.farming;
  const note = (key) => p['farmingConditionsQuestion.' + key];
  const show = (key) => statementRows('farming.meetsConditions', confirmationByText.get(note(key)));
  const [question, ...programs] = p.farmProgramsQuestion.split('\n');
  let body =
    detail('Which programs count?', paragraphs(programs.slice(0, -1).join('\n'))) +
    field('farming.agriPrograms', '', 'boolean', question + '\n' + programs.at(-1));
  body += btn('Unsure', 'programHelp', 'outline');
  if (!values['farming.agriPrograms']) return panel('Farm programs', body);
  const method = values['farming.method'];
  body += field('farming.method', 'Accounting method', fields.farming.method);
  body += field('farming.lossType', '', fields.farming.lossType, p.farmLossQuestion);
  if (!method) return panel('Farm programs and method', body);
  if (values['farming.agriPrograms'] !== 'true' && method === 'accrual' && slipAmount('t4aSlips', 'box048')) {
    body += renderFields('farming.t4aReportedEarlier', 'money');
    if (values['farming.earlierOnly'] === 'true')
      return body + field('farming.meetsConditions', '', 'boolean', p['lateT4aConditionsQuestion.farming']);
  }
  let pages = panel('Farm programs and method', body);
  if (values['farming.agriPrograms'] === 'true') return pages + programEntry(method);
  body = '';

  body += '<p class="answer-hint">' + answerHint + '</p>' + show('farm') + show(method);
  pages += panel('Farm conditions', body);
  body = '';
  const home = 'farming.homeOffice';
  const amounts = (keys) => keys.some((k) => entered(home + '.' + k));
  const costs = () =>
    Object.keys(fields.farming.expenses).some(
      (code) => (method === 'cash' || !['9937', '9938'].includes(code)) && entered('farming.expenses.' + code),
    ) || amounts(preview.homeKeys);
  for (const [kind, groups] of Object.entries(preview.farmGroups)) {
    body = '';
    if (kind === 'income')
      body += '<h3>Sales and rent</h3>' + show('sales') + '<h3>Timing and payments</h3>' + show('payments');
    if (body) pages += panel('Sales and payments', body);
    body = '';
    for (const [title, rows] of Object.entries(groups)) {
      if (kind === 'expenses' && title === 'Buildings, land and insurance') {
        pages += panel('Crops, livestock and machinery', body);
        body = '';
      }
      if (method !== 'cash' && title === 'Previous inventory adjustments') continue;
      const prefix = 'farming.' + kind + '.';
      const renderLine = ([code, label]) => {
        const path = prefix + code;
        const help = { 9470: 1, 9540: 2 }[code];
        return (
          field(path, code + ' · ' + label.replace(' (specify):', ''), 'money') +
          (help ? '<small>' + escapeText(p.farmIncomeHelp.split('\n')[help].slice(2)) + '</small>' : '') +
          (note(code) ? whenEntered(() => entered(path), show(code)) : '') +
          (code === '9601' && slipAmount('t4aSlips', 'box048')
            ? show(method === 'cash' ? 'box048' : 'earlierFees')
            : '')
        );
      };
      const filled = ([code]) => populated(prefix + code) || (code === '9601' && slipAmount('t4aSlips', 'box048'));
      const active = rows.filter(filled),
        rest = rows.filter((row) => !filled(row));
      const lines =
        active.map(renderLine).join('') +
        (active.length && rest.length
          ? detail('More · ' + pretty(title).toLowerCase(), rest.map(renderLine).join(''))
          : rest.map(renderLine).join(''));
      const tips = title === 'crops' ? detail('Grains and delivery tickets', paragraphs(p.grainHelp)) : '';
      body += detail(title === 'other' ? 'Other farm income' : pretty(title), tips + lines, active.length > 0);
    }
    pages += panel('Farm ' + kind, body);
    body = '';
  }
  if (method === 'cash') {
    const inventory = 'farming.inventory.';
    body += detail(
      'Year-end inventory',
      instructions(p.farmInventoryHelp, 'How to value stock') +
        field(inventory + 'purchasedValue', 'Purchased stock', 'money') +
        field(inventory + 'fairMarketValue', 'Market value of all stock', 'money') +
        field(inventory + 'optional', 'Optional amount to include', 'money') +
        whenEntered(() => populated('farming.inventory'), show('inventory')),
      populated('farming.inventory'),
    );
  }
  body += detail(
    'Farmhouse workspace',
    preview.homeKeys
      .map((key) => {
        const path = home + '.' + key;
        return (
          field(path, key === 'other' ? 'Other workspace costs, including rent' : pretty(key), 'money') +
          (note(key) ? whenEntered(() => entered(path), show(key)) : '')
        );
      })
      .join('') +
      whenEntered(() => amounts(preview.homeKeys), show('homeOffice')) +
      whenEntered(() => amounts(preview.homeKeys.filter((k) => k !== 'carriedForward')), show('current')),
    populated(home),
  );
  return (
    pages +
    panel('Inventory and workspace', body) +
    panel(
      'Review farm conditions',
      whenEntered(costs, '<h3>Shared costs and personal use</h3>' + show('costs')) +
        field('farming.meetsConditions', '', 'boolean', note('confirm')),
    )
  );
}
function fhsaEntry() {
  const p = prompts.fhsa;
  const w = 'fhsa.withdrawals.';
  const q = (k) => p['FHSA_WITHDRAWAL_QUESTIONS.' + k];
  const statement = 'fhsa.statement.';
  const prior = values['fhsa.openedFirstIn2025'] === 'false';
  const yes = values.hasWithdrawals === 'true';
  const paid = () => entered('fhsa.contributions2025');
  const needsSteps = () => paid() || entered(statement + 'unusedContributions');
  let body =
    renderFields('fhsa.openedFirstIn2025', 'boolean') +
    renderFields('fhsa.contributions2025', 'money') +
    '<h2>Withdrawals</h2>' +
    field('hasWithdrawals', '', 'boolean', q('slips'));
  if (yes) {
    body += cards(w + 'slips', 'T4FHSA slip', (path) => {
      const boxes = Object.keys(fields.fhsa.withdrawals.slips.repeat);
      const group = (keys) =>
        '<div class="grid">' + keys.map((k) => field(path + '.' + k, pretty(k), 'money')).join('') + '</div>';
      return (
        group(boxes.slice(0, 6)) +
        detail(
          'More · boxes 32 to 38',
          group(boxes.slice(6)),
          boxes.slice(6).some((k) => populated(path + '.' + k)),
        )
      );
    });
    const qualifying = () => slipAmount('fhsa', 'box20');
    body += whenEntered(qualifying, field(w + 'sameAddress', '', 'boolean', q('sameAddress')));
    if (prior)
      body +=
        field(w + 'priorTaxableWithdrawal', '', 'boolean', q('priorTaxableWithdrawal')) +
        whenEntered(needsSteps, field(w + 'firstQualifyingIn2024', '', 'boolean', q('firstQualifyingIn2024')));
    body += whenEntered(
      () => paid() && (qualifying() || (prior && values[w + 'firstQualifyingIn2024'] === 'true')),
      field(w + 'contributionsAfterFirstQualifying', '', 'money', q('contributionsAfterFirstQualifying')),
    );
    body += '<p>' + escapeText(q('unsure')) + '</p>';
  }
  if (prior) {
    body += '<h2>Participation room statement</h2>' + paragraphs(p['FHSA_ENTRY_QUESTIONS.statement']);
    const lines = {
      variableB2024: '4 · Variable B for 2024',
      carryforward2025: '15 · Carryforward for 2025',
      annualLimitsPriorYears: '42 · Total annual limits through 2024',
      deductionsPriorYears: '44 · Total deductions through 2024',
      unusedContributions: '52 · Unused contributions',
    };
    body += Object.entries(lines)
      .map(([k, label]) => field(statement + k, label, 'money'))
      .join('');
    if (yes && values[w + 'firstQualifyingIn2024'] === 'true')
      body += whenEntered(
        needsSteps,
        ['contributions2024', 'contributionsBeforeFirstQualifying2024']
          .map((k) => field(statement + k, '', 'money', q(k)))
          .join(''),
      );
    if (yes && values[w + 'priorTaxableWithdrawal'] === 'true')
      body += whenEntered(
        paid,
        field(statement + 'participationRoom2025', '', 'money', q('participationRoom2025')),
      );
  }
  return body + renderFields('fhsa.amountToDeduct', 'money');
}
function supportsEntry() {
  const p = prompts.disabilitySupports;
  const q = (k) => p['DISABILITY_SUPPORTS_QUESTIONS.' + k];
  const paid = q('paid').split('\n');
  const wage = paid.pop();
  const warning = paid.splice(3, 1)[0].slice(2);
  let body =
    '<p class="notice">' +
    escapeText(warning) +
    '</p>' +
    detail(
      'Eligible supports and documents',
      paragraphs(p.DISABILITY_SUPPORTS_HELP) + '<p>' + escapeText(preview.supportsUrl) + '</p>',
    ) +
    field('disabilitySupports.paid', '', 'money', paid.join('\n'));
  if (slipAmount('t4Slips', 'box14') && !selected.has('medicalExpenses')) {
    body +=
      paragraphs(wage) +
      field(
        'medicalExpenses.expenses',
        'Line 33099 · Medical expenses',
        'money',
        prompts.medicalExpenses.MEDICAL_EXPENSES_QUESTION,
      ) +
      field(
        'medicalExpenses.wageLossPlanIncome',
        '',
        'boolean',
        prompts.medicalExpenses.MEDICAL_WAGE_LOSS_QUESTION,
      );
  }
  for (const key of ['reimbursed', 'schoolWeeks', 'otherEarnedIncome', 'meetsConditions'])
    body += field('disabilitySupports.' + key, '', fields.disabilitySupports[key], q(key));
  return body;
}
const claimScreens = {
  foreignPensions: pensionEntry,
  farmLandSales: parcelEntry,
  homeSales: homeEntry,
  northernResidents: northernEntry,
  farming: farmEntry,
  fhsa: fhsaEntry,
  disabilitySupports: supportsEntry,
};
function claimStop() {
  if (page === 'farming') {
    if (values['farming.meetsConditions'] === 'false' && values['farming.method'])
      return preview.farmStops[values['farming.agriPrograms'] === 'true' ? 0 : 1];
  }
  if (
    page === 'fhsa' &&
    values.hasWithdrawals === 'true' &&
    ['box24', 'box32', 'box34', 'box36', 'box38'].some((k) => slipAmount('fhsa', k))
  )
    return preview.withdrawalStop;
  if (page === 'northernResidents')
    for (const [path, message] of Object.entries(preview.northernStops))
      if (
        values[path] === 'false' &&
        (
          document.getElementById(path + 'false') || app.querySelector('[data-confirm="' + path + '"]')
        )?.getClientRects().length
      )
        return message;
  if (
    page === 'disabilitySupports' &&
    entered('disabilitySupports.paid') &&
    values['disabilitySupports.paid'] !== values['disabilitySupports.reimbursed'] &&
    values['disabilitySupports.meetsConditions'] === 'false'
  )
    return preview.supportsStop;
}
// Keep the common business question intact but separate unrelated subjects.
function businessChecks() {
  const [lead, ...items] = checks.selfEmployment.ask.split('\n');
  const groups = [
    ['Ownership and income', 0, 4],
    ['Reserves and tax rules', 4, 7],
    ['Equipment and depreciation', 7, 9],
    ['Vehicles', 9, 12],
    ['Property changes', 12, 16],
    ['Location and payments', 16, items.length],
  ];
  return (
    groups
      .map(([title, start, end]) => {
        if (title === 'Vehicles' && !selected.has('businessVehicle') && values.extraClaims !== 'true') return '';
        const lines = items
          .slice(start, end)
          .filter((_, i) => start + i !== 18 || slipAmount('t4aSlips', 'box028'));
        return lines.length ? detail(title, guidance('scope.selfEmployment', lines)) : '';
      })
      .join('') + field('scope.selfEmployment', '', 'boolean', lead)
  );
}
