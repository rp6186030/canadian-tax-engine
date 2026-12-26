'use strict';
// Only entries and wording are interactive. All amounts on the result are fixture lines.
function years(path, text) {
  const list = Array.from({ length: counts[path] || 0 }, (_, i) => values[path + '.' + i]).join(', ');
  if (values[path] === undefined) values[path] = list;
  return instructions(text, 'Which years count?') + field(path, 'Years, separated by commas', 'string');
}
function holding(path, q) {
  const held = path + '.held365Days';
  return (
    field(held, '', 'boolean', q('held365Days')) +
    (values[held] === 'false'
      ? instructions(q('lifeEvents'), 'See the numbered events') +
        field(path + '.lifeEvents', 'Event numbers, separated by commas', 'string')
      : '')
  );
}
function homeEntry() {
  const p = prompts.homeSales;
  return cards(
    'homeSales',
    'Property',
    (path) => {
      const get = (k) => values[path + '.' + k],
        type = get('type'),
        home = type === 'home',
        t = path + '.spouseTransfer',
        kind = values[t + '.kind'];
      const base = (k) => p['HOME_SALE_QUESTIONS.' + k];
      const transfer = home && values['transfer.' + path] === 'true';
      const variant = kind + '.' + (get('yearAcquired') < '1993' ? 'early' : 'recent') + '.';
      const q = (k) => (transfer && kind && p[variant + k]) || base(k);
      let body = field(path + '.type', '', fields.homeSales.repeat.type, base('type'));
      if (!type) return body;
      if (home)
        body += field(
          'transfer.' + path,
          'Did a current or former spouse or common-law partner transfer this home or a share to you?',
          'boolean',
        );
      if (transfer)
        body +=
          field(t + '.kind', '', fields.homeSales.repeat.spouseTransfer.kind, p['death.recent.kind']) +
          field(t + '.joint', '', 'boolean', q('joint'));
      body += field(path + '.yearAcquired', '', 'number', q('yearAcquired'));
      if (transfer && kind) {
        body +=
          field(t + '.yearTransferred', '', 'number', q('yearTransferred')) +
          field(t + '.rolloverConfirmed', '', 'boolean', q('rolloverConfirmed')) +
          years(t + '.principalYears', q('principalYears')) +
          field(t + '.adjustedCostBase', '', 'money', q('carriedCost'));
        if (kind === 'living') body += field(t + '.gainIsMine', '', 'boolean', q('gainIsMine'));
      }
      const first =
        transfer && values[t + '.joint'] === 'false' ? values[t + '.yearTransferred'] : get('yearAcquired');
      if (home && first >= '2024') body += holding(path, q);
      for (const k of ['proceeds', 'adjustedCostBase', 'outlaysAndExpenses'])
        body += field(path + '.' + k, '', 'money', q(k));
      if (home)
        body +=
          '<h3>Principal residence</h3>' +
          years(path + '.designatedYears', q('designatedYears')) +
          whenEntered(
            () => get('designatedYears') || (transfer && values[t + '.principalYears']),
            field(
              path + '.designationConfirmed',
              '',
              'boolean',
              !transfer && get('yearAcquired') < '1993'
                ? p['designationConditions.early']
                : q('designationConfirmed'),
            ),
          );
      return (
        body +
        field(
          path + '.meetsConditions',
          '',
          'boolean',
          transfer && kind ? q('meetsConditions') : p['saleConditions.' + type],
        )
      );
    },
    1,
  );
}
function dispositionCards(path) {
  const rental = page === 'rentalIncome',
    classPath = path.slice(0, -13),
    number = values[classPath + '.class'];
  const building = rental && !['8', '12'].includes(number);
  const q = (k) => prompts.rentalIncome['rentalSaleHelp.' + k];
  return cards(path, 'Sale', (at) => {
    let body = rental ? field(at + '.yearAcquired', '', 'number', q('yearAcquired')) : '';
    for (const k of ['capitalCost', 'proceeds', 'sellingExpenses'])
      body += field(at + '.' + k, pretty(k), 'money', rental ? q(k) : '');
    if (building) {
      body +=
        '<h3>Land</h3>' +
        ['adjustedCostBase', 'proceeds', 'sellingExpenses']
          .map((k) => field(at + '.land.' + k, 'Land · ' + pretty(k), 'money'))
          .join('') +
        field(at + '.housingUnit', '', 'boolean', q('housingUnit'));
      if (values[at + '.housingUnit'] === 'true' && values[at + '.yearAcquired'] >= '2024') body += holding(at, q);
    }
    if (rental)
      body += field(
        at + '.meetsConditions',
        '',
        'boolean',
        prompts.rentalIncome['rentalSaleConditions.' + building],
      );
    return body;
  });
}
function programEntry(method) {
  const p = prompts.farming;
  let body = '<h2>AgriStability and AgriInvest · T1163</h2>' + instructions(p.agriHelp, 'How to copy your totals');
  for (const [group, sets] of Object.entries(preview.programRows)) {
    body += '<h3>' + pretty(group) + '</h3>';
    for (const [name, rows] of Object.entries(sets)) {
      const prefix = 'farming.' + group + '.';
      body += detail(
        name,
        rows
          .filter(([code]) => method === 'cash' || !['9937', '9938'].includes(code))
          .map(([code, label]) => field(prefix + code, code + ' · ' + label, 'money'))
          .join(''),
        rows.length === 1 || rows.some(([code]) => populated(prefix + code)),
      );
    }
  }
  if (method === 'cash') body += renderFields('farming.inventory', fields.farming.inventory);
  const { personalPart, ...home } = fields.farming.homeOffice;
  return (
    body +
    renderFields('farming.homeOffice', home) +
    field('farming.meetsConditions', '', 'boolean', p['agriConditions.' + method])
  );
}
function minimumResult(lines) {
  const find = (form, line, part) =>
    lines.find((l) => l.form === form && l.line === line && (!part || l.part === part))?.amount;
  const amount = find('T691', '11', 'Part 5');
  if (!hasAmount(amount)) return '';
  return (
    '<section class="notice"><h2>Minimum tax applies</h2><p>Your federal tax includes an extra ' +
    dollars(amount) +
    ' because the minimum tax is higher than your regular tax. The balance above already includes it.</p>' +
    [
      ['T691', '11', 'Federal minimum tax · Part 5', 'Part 5'],
      ['T1', '41700', 'Federal tax after minimum tax'],
      ['T1', '42000', 'Net federal tax'],
      ['SK428', '68', 'Saskatchewan additional tax'],
      ['T1', '42800', 'Saskatchewan tax'],
      ['T1', '43500', 'Total payable'],
    ]
      .map(([form, n, label, part]) =>
        find(form, n, part) ? row(label + ' · ' + form + ' ' + n, dollars(find(form, n, part))) : '',
      )
      .join('') +
    '</section>'
  );
}
