'use strict';
// The preview compares supplied entries for display only. Never calculate a
// class balance, prorate it or allocate proceeds in the browser.
const buildingQuestion = (key) => prompts.farmCca['farmBuildingQuestions.' + key];
const buildingClass = (at) => preview.buildingClasses.includes(values[at + '.class']);
const farmRows = () => Array.from({ length: counts['farmCca.classes'] ?? 1 }, (_, i) => 'farmCca.classes.' + i);
const salesIn = (at) =>
  Array.from({ length: counts[at + '.dispositions'] || 0 }, (_, i) => at + '.dispositions.' + i);
const soldBuildings = () => (selected.has('farmCca') ? farmRows().filter(buildingClass).flatMap(salesIn) : []);
const belowCost = (sale) =>
  !!values[sale + '.proceeds'] && Number(values[sale + '.proceeds']) < Number(values[sale + '.capitalCost']);
const needsClassCost = (at) =>
  values[at + '.hasPropertyAtYearEnd'] === 'true' &&
  (entered(at + '.openingUcc') || entered(at + '.additions')) &&
  salesIn(at).some(belowCost);
const sharedClass = (at) => salesIn(at).length > 1 || values[at + '.hasPropertyAtYearEnd'] === 'true';
function belowBalance(at, sale) {
  if (!belowCost(sale)) return false;
  const price = Number(values[sale + '.proceeds']);
  if (price < Number(values[at + '.openingUcc']) || price < Number(values[at + '.additions'])) return true;
  return entered(at + '.openingUcc') && entered(at + '.additions') && values[sale + '.belowBalance'] === 'true';
}
function earlierGainCheck(sale) {
  const at = sale.split('.dispositions.')[0];
  return belowBalance(at, sale) && (!sharedClass(at) || values[sale + '.belowShare'] === 'true');
}
function linkedSales(i) {
  return soldBuildings().filter((sale) => Number(values[sale + '.landSale']) === i + 1);
}
function movedPrice(i) {
  const path = 'farmLandSales.' + i + '.';
  return (
    Number(values[path + 'proceeds']) > Number(values[path + 'adjustedCostBase']) &&
    linkedSales(i).some(earlierGainCheck)
  );
}
function buildingApplies(tag) {
  const rows = farmRows(),
    buildings = rows.filter(buildingClass);
  switch (tag) {
    case 'special':
      return values['farmCca.specialAcquisition'] === 'true';
    case 'inherited':
      return (
        buildingApplies('special') &&
        values['farmCca.inheritedThisYear'] === 'true' &&
        buildings.some(
          (at) =>
            values[at + '.hasPropertyAtYearEnd'] === 'false' &&
            salesIn(at).some((k) => values[k + '.yearAcquired'] === '2025'),
        )
      );
    case 'purchase':
      return rows.some((at) => entered(at + '.additions'));
    case 'empty':
      return rows.some((at) => values[at + '.hasPropertyAtYearEnd'] === 'false' && salesIn(at).length);
    case 'equipmentSale':
      return rows.some((at) => !buildingClass(at) && salesIn(at).length);
    case 'earlier':
      return soldBuildings().some(earlierGainCheck);
  }
  const [code, part] = tag.split('.');
  return buildings.some((at) => {
    if (!salesIn(at).some((sale) => belowBalance(at, sale))) return false;
    if (code === 'limited' + values[at + '.class'])
      return (
        values[at + '.hasPropertyAtYearEnd'] === 'true' || (buildingApplies('special') && salesIn(at).length > 1)
      );
    if (code !== 'timing' + values[at + '.class']) return false;
    return (part !== '2' && entered(at + '.additions')) || (part !== '1' && salesIn(at).length > 1);
  });
}
function buildingConfirmation() {
  const mixed = farmRows().some(
    (at) =>
      !buildingClass(at) && (entered(at + '.openingUcc') || entered(at + '.additions') || salesIn(at).length),
  );
  const key =
    'farmBuildingChecks.' + (values['farmCca.days'] === '365' ? 'full' : 'partial') + (mixed ? '.mixed' : '');
  return (
    panel(
      'How you acquired the property',
      field('farmCca.specialAcquisition', '', 'boolean', buildingQuestion('specialAcquisition')) +
        whenEntered(
          () => values['farmCca.specialAcquisition'] === 'true',
          field('farmCca.inheritedThisYear', '', 'boolean', buildingQuestion('inheritedThisYear')),
        ),
    ) + checkPanels('Farm depreciation conditions', 'farmCca.meetsConditions', prompts.farmCca[key])
  );
}
function extraLand() {
  return (counts.farmLandSales || 1) === 1 ? btn('+ Add extra land as parcel 2', 'extraLand', 'outline') : '';
}
function buildingPanels(sale, title, remove) {
  const parcels = Array.from({ length: counts.farmLandSales || 1 }, (_, i) => String(i + 1));
  const ask = (key, type) => field(sale + '.' + key, '', type, buildingQuestion(key));
  if (parcels.length === 1) values[sale + '.landSale'] = '1';
  const help = buildingQuestion('parcelHelp');
  const url = help.match(/https:\/\/[^)]+/)[0];
  const note = escapeText(help).replace(
    url,
    '<a href="' + escapeText(url) + '" target="_blank" rel="noreferrer">CRA source</a>',
  );
  return (
    panel(
      title + ' · Land and ownership',
      paragraphs(buildingQuestion('sales')) +
        (parcels.length === 1
          ? '<p><b>Parcel 1</b> · Linked automatically. Enter the land details under Farm land sales.</p>'
          : ask('landSale', parcels)) +
        '<p>' +
        note +
        '</p>' +
        extraLand() +
        ask('yearAcquired', 'number') +
        remove,
    ) +
    panel(
      title + ' · Price and costs',
      ['capitalCost', 'proceeds', 'sellingExpenses'].map((k) => ask(k, 'money')).join(''),
    ) +
    panel(title + ' · Farm property test', ask('qualified', tri))
  );
}
function buildingYearEnd(at) {
  const ask = (key, type) => field(at + '.' + key, '', type, buildingQuestion(key));
  let body =
    ask('hasPropertyAtYearEnd', 'boolean') +
    whenEntered(() => needsClassCost(at), ask('classCapitalCost', 'money'));
  // For shared classes the actual line 9 amount belongs to the engine.
  // Use the person's worksheet comparison without calculating any amounts.
  for (const [index, sale] of salesIn(at).entries()) {
    if (!belowCost(sale)) continue;
    const label = 'Building ' + (index + 1) + ' · ';
    if (
      entered(at + '.openingUcc') &&
      entered(at + '.additions') &&
      Number(values[sale + '.proceeds']) >=
        Math.max(Number(values[at + '.openingUcc']), Number(values[at + '.additions']))
    )
      body += field(
        sale + '.belowBalance',
        label + 'Was the price below the class balance including additions?',
        'boolean',
      );
    body += whenEntered(
      () => sharedClass(at) && belowBalance(at, sale),
      field(
        sale + '.belowShare',
        label + 'Was the price below the building’s share of the class balance (T4002, Calculation A, line 9)?',
        'boolean',
      ),
    );
  }
  return body;
}
