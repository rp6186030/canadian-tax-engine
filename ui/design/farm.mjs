// Resolve each conditional clause once, while the engine is available to the generator.
export function farmCopy(farm, fields, add) {
  for (const key of ['farmProgramsQuestion', 'farmIncomeHelp', 'grainHelp', 'farmInventoryHelp'])
    add('farming', key, farm[key]);
  const question = (entry = {}, slips = []) =>
    farm
      .farmingConditionsQuestion(
        {
          method: 'cash',
          income: {},
          expenses: {},
          inventory: null,
          homeOffice: null,
          ...entry,
        },
        slips,
      )
      .split('\n');
  const common = question();
  const extra = (entry, slips = []) => question(entry, slips).filter((line) => !common.includes(line));
  const costs = extra({ expenses: { 9661: 1 } });
  const home = extra({ homeOffice: {} }).filter((line) => !costs.includes(line));
  const current = extra({ homeOffice: { heat: 1 } }).filter(
    (line) => !costs.includes(line) && !home.includes(line),
  );
  const save = (key, lines) => {
    if (lines.length) add('farming', 'farmingConditionsQuestion.' + key, lines);
  };
  save('confirm', [common[0]]);
  save('farm', [common[1], common[3]]);
  for (const method of fields.method) save(method, [question({ method })[2]]);
  save('sales', common.slice(4, 6));
  save('payments', common.slice(6));
  save('costs', costs);
  save('inventory', extra({ inventory: {} }));
  save(
    'earlierFees',
    question({ method: 'accrual' }, [{ box048: 1 }]).filter(
      (line) => !question({ method: 'accrual' }).includes(line),
    ),
  );
  save('box048', extra({}, [{ box048: 1 }]));
  save('homeOffice', home);
  save('current', current);
  for (const key of Object.keys(fields.homeOffice))
    save(
      key,
      extra({ homeOffice: { [key]: 1 } }).filter((line) => ![...costs, ...home, ...current].includes(line)),
    );
  const e = farm.farmExpenses;
  const groups = {
    income: farm.farmIncome,
    expenses: {
      Crops: e.slice(0, 4),
      Livestock: e.slice(4, 7),
      Machinery: e.slice(7, 9),
      'Buildings, land and insurance': e.slice(9, 16),
      'Interest, office and other costs': e.slice(16, 24),
      'Previous inventory adjustments': e.slice(24, 26),
      'Other expenses': e.slice(26),
    },
  };
  for (const [kind, group] of Object.entries(groups)) {
    for (const [code] of Object.values(group).flat()) {
      fields[kind][code] = 'money';
      save(
        code,
        extra({ [kind]: { [code]: 1 } }).filter((line) => !costs.includes(line)),
      );
    }
  }
  return groups;
}
