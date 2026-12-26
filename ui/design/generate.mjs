import { confirmation, rentalTriggers } from './confirmations.mjs';
import { farmCopy } from './farm.mjs';
import { createServer } from 'vite';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { groups, attached, noScreenYet } from './catalog.mjs';
import { sections, topics } from './scope.mjs';
import { snapshotExamples } from './fixtures.mjs';
import { resolve } from 'node:path';
process.chdir(resolve(import.meta.dirname, '../..'));
const { fields } = await import('./fields.mjs');
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});
const load = (path) => server.ssrLoadModule('/engine/' + path + '.ts');
const scope = await load('input/scope');
const { checkInput } = await load('input/check-input');
const { SECTION_IDS, NO_ENTRIES } = await load('input/sections/index');
const modules = {};
for (const file of readdirSync('engine/input/sections').sort()) {
  const id = file.split('.')[0];
  modules[id] = await load('input/sections/' + id);
}
const reasons = {
  ...scope,
  ...(await load('federal/minimum-tax')),
  ...modules.t4,
  ...modules.t5,
  ...modules.partner,
};
const checks = {};
for (const file of readdirSync('engine/input/questions').sort()) {
  const group = file.split('.')[0];
  for (const set of Object.values(await load('input/questions/' + group)))
    for (const [key, q] of Object.entries(set)) checks[key] = { group, ask: q.ask, message: q.message };
}
const examples = await snapshotExamples(load);
delete fields.farmCca.classes.repeat.dispositions.repeat.path;
delete fields.farmLandSales.repeat.path;
delete fields.farmLandSales.repeat.gain;
delete fields.capitalGainsDeduction.history[0];
delete fields.lateT4a;
delete fields.homeSales.repeat.index;
fields.farming.agriPrograms = 'boolean';
const rentalClass = fields.rentalIncome.cca.classes.repeat;
Object.assign(rentalClass, rentalClass.sales);
delete fields.rentalIncome.cca.coOwned;
delete rentalClass.sales;
delete rentalClass.dispositions.repeat.path;
for (const schema of [
  fields.t5013Slips.repeat,
  fields.t3Slips.repeat,
  fields.t5Slips.repeat,
  fields.capitalGains.dispositions.repeat,
  fields.otherInterest,
  fields.foreignIncome.repeat,
  fields.dividendsWithoutSlip,
])
  schema.joint = 'boolean';

await server.close();
const titles = Object.assign({ about: 'About you' }, ...Object.values(groups));
assert.deepEqual(
  [...SECTION_IDS].sort(),
  [...Object.keys(titles).slice(1), ...Object.keys(attached), ...Object.keys(noScreenYet)].sort(),
);
assert.deepEqual(Object.keys(checks).sort(), Object.keys(scope.QUESTIONS).sort());
const prompts = {};
function add(screen, id, value) {
  if (!value || Object.hasOwn(noScreenYet, screen)) return;
  if (typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, v] of Object.entries(value)) add(screen, id + '.' + key, v);
  } else {
    assert(titles[screen], screen);
    const text = Array.isArray(value) ? value.join('\n') : value;
    assert.equal(typeof text, 'string', id);
    (prompts[screen] ??= {})[id] = text;
  }
}
const land = modules.farmLandQuestions;
add('farmLandSales', 'farmLandQuestions', land.farmLandQuestions);
add('farmLandSales', 'deductionQuestions', land.deductionQuestions);
add('farmLandSales', 'farmLandConditions', land.farmLandConditions(false));
add('farmLandSales', 'farmLandLoss', land.farmLandConditions(true));
const buildings = modules.farmBuildingQuestions;
add('farmCca', 'farmBuildingQuestions', buildings.farmBuildingQuestions);
for (const specialAcquisition of [false, true])
  for (const split of [false, true])
    for (const loss of [false, true]) {
      const id = ['farmLinked', specialAcquisition, split, loss].join('.');
      add('farmLandSales', id, land.farmLandConditions(loss, { building: true, split, specialAcquisition }));
    }
const screens = {
  homeSaleQuestions: 'homeSales',
  jointInvestments: 'jointInvestmentConditions',
  northernQuestions: 'northernResidents',
  t4fhsa: 'fhsa',
  adultCare: 'otherDependants',
  'benefit-questions': 'benefits',
  childDisability: 'dependentChildren',
  dividends: 'dividendsWithoutSlip',
  eiSocialBenefits: 't4eSlips',
  pensions: 't4aSlips',
  rentalCca: 'rentalIncome',
  seniors: 'cppElection',
  t5013Questions: 't5013Slips',
  t3: 't3Slips',
  t4: 't4Slips',
  t4a: 't4aSlips',
  t4rsp: 't4rspSlips',
  t5: 't5Slips',
};
for (const [file, m] of Object.entries(modules))
  for (const [id, v] of Object.entries(m)) {
    if (id === 'EMPLOYMENT_EXPENSE_GROUPS') {
      for (const g of v) add(file, id + '.' + g.title, g.statements);
      continue;
    }
    if (
      !/QUESTIONS?$|HELP$|_CONDITIONS$|^EMPLOYEE_GST_AMOUNTS$|^OTHER_BOXES$|^OTHER_AMOUNTS$|^TURNED_18$|^omitRentalCca$/.test(
        id,
      )
    )
      continue;
    if (id === 'PARTNER_QUESTIONS') {
      for (const [key, text] of Object.entries(v))
        add(
          ['maritalStatus', 'statusChangedIn2025', 'hasDependants'].includes(key) ? 'about' : 'partner',
          id + '.' + key,
          text,
        );
    } else
      add(
        id === 'AWARD_CONDITIONS'
          ? 'scholarships'
          : id === 'T5007_BOX11_QUESTION'
            ? 't5007Slips'
            : (screens[file] ?? file),
        id,
        v,
      );
  }
// Render conditional wording at build time only. Keep variants separate.
const b = modules['benefit-questions'];
for (const partner of [true, false])
  for (const key of ['ccbConditions', 'cgebConditions', 'ccbChildConditions', 'cgebChildConditions']) {
    add('benefits', key + '.' + (partner ? 'couple' : 'single'), b[key](partner, true));
  }
const filled = (keys) => Object.fromEntries(keys.map((k) => [k, 1]));
const classes = (ids) => ids.map((n) => ({ class: n, dispositions: [], openingUcc: 1, additions: 1, claim: 1 }));
const s = modules.selfEmployment,
  r = modules.rentalIncome,
  cca = modules.rentalCca;
for (const kind of fields.selfEmployment.kind)
  add(
    'selfEmployment',
    'selfEmploymentConditionsQuestion.' + kind,
    s.selfEmploymentConditionsQuestion(
      {
        kind,
        expenses: filled(s.costKeys),
        goodsSold: filled(s.goodsKeys),
        homeOffice: filled(s.homeKeys),
        otherIncome: 1,
        t4aReportedEarlier: 1,
      },
      [{ box020: 1, box048: 1 }],
    ),
  );
for (const days of [365, 100])
  add(
    'businessCca',
    'businessCcaConditionsQuestion.' + (days === 365 ? 'full' : 'partial'),
    modules.businessCca.businessCcaConditionsQuestion({ days, classes: classes(['8', '12', '50']) }),
  );
const vehicle = { electricity: 1, other: 1, parking: 1, supplementaryInsurance: 1, totalKm: 2, businessKm: 1 };
for (const [key, options] of Object.entries({
  running: {},
  lease: { lease: { year: 2024 } },
  ...Object.fromEntries(
    fields.businessVehicle.interest.vehicle.map((vehicle) => [vehicle, { interest: { vehicle } }]),
  ),
  ...Object.fromEntries(
    ['10', '10.1', '54'].flatMap((n) =>
      [true, false]
        .filter((passenger) => passenger || n !== '10.1')
        .flatMap((passenger) =>
          [true, false].map((opening) => [
            'Class ' + n + (passenger ? ' passenger' : ' other') + (opening ? ' opening' : ' purchase'),
            { cca: { class: n, passenger, openingUcc: opening ? 1 : 0, days: 365, costBeforeTax: 1 } },
          ]),
        ),
    ),
  ),
}))
  add(
    'businessVehicle',
    'businessVehicleConditionsQuestion.' + key,
    modules.businessVehicle.businessVehicleConditionsQuestion({ ...vehicle, ...options }),
  );
add(
  'rentalIncome',
  'rentalConditionsQuestion',
  r.rentalConditionsQuestion({ expenses: filled(r.expenseKeys), otherIncome: 1, personalPortion: 1 }),
);
const numbers = fields.rentalIncome.cca.classes.repeat.class;
for (const n of numbers) add('rentalIncome', 'rentalCcaFieldHelp.' + n, cca.rentalCcaFieldHelp(n));
add(
  'rentalIncome',
  'rentalCcaConditionsQuestion',
  cca.rentalCcaConditionsQuestion({ classes: classes(numbers), landAdditions: 1 }),
);
add(
  'rentalIncome',
  'rentalCcaConditionsQuestion.opening',
  cca.rentalCcaConditionsQuestion({ classes: [{ class: '1', openingUcc: 1 }] }),
);
add('movingExpenses', 'movingWorkQuestion', modules.movingExpenses.movingWorkQuestion(true, true, true));
add(
  't3Slips',
  't3ConditionsQuestion',
  modules.t3.t3ConditionsQuestion([filled(Object.keys(fields.t3Slips.repeat))]),
);
// Compare each engine bullet with the base wording so extra statements
// retain their triggers and stable checkbox IDs across edits and multiple slips.
const partnershipQuestion = modules.t5013Questions.t5013ConditionsQuestion;
const probes = {
  nonActive: { box002: '1' },
  business: { box104: 1 },
  rent: { box107: 1 },
  loss: { box108: 1 },
  charges: { box210: 1 },
  financing: { box215: 1 },
  gain: { box151: 1 },
  income: { foreign: [{ box135: 1 }] },
  tax: { foreign: [{ box171: 1 }] },
};
const baseSlip = { foreign: [], box128: 1 };
const baseLines = partnershipQuestion([baseSlip]).split('\n');
const extraLines = new Map();
for (const [name, probe] of Object.entries(probes)) {
  const extra = partnershipQuestion([{ ...baseSlip, ...probe }])
    .split('\n')
    .filter((line) => !baseLines.includes(line) && !extraLines.has(line));
  assert.equal(extra.length, 1, name);
  extraLines.set(extra[0], name);
}
const fullQuestion = partnershipQuestion(Object.values(probes).map((probe) => ({ ...baseSlip, ...probe })));
assert.equal(fullQuestion.split('\n').length, baseLines.length + extraLines.size);
add('t5013Slips', 't5013ConditionsQuestion', fullQuestion);
const payment = { total: 2, childSupport: 1 };
add(
  'supportPayments',
  'supportConditionsQuestion',
  modules.supportPayments.supportConditionsQuestion(payment, payment),
);
const excluded = {
  t4Slips: [...Object.keys(modules.t4.OUT_OF_SCOPE_BOXES), 'box55'],
  t5Slips: Object.keys(modules.t5.OUT_OF_SCOPE_T5_BOXES),
  t3Slips: Object.keys(fields.t3Slips.repeat).filter(
    (k) => /^box/.test(k) && !/^box(21|23|25|26|32|34|39|42|49|50|51)$/.test(k),
  ),
};
const stops = Object.fromEntries(
  Object.entries(reasons)
    .filter(([, r]) => r?.message)
    .map(([id, r]) => [id, r.message]),
);
// Fixed examples use the prompts for the costs actually shown, not every possible cost.
function presence(value) {
  if (Array.isArray(value)) return value.map(presence);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, presence(v)]));
  return value === '0.00' ? 0 : value;
}
for (const example of examples) {
  const { selfEmployment, businessVehicle, rentalIncome, businessCca } = presence(example.input);
  if (businessCca)
    add(
      'businessCca',
      'businessCcaConditionsQuestion.example',
      modules.businessCca.businessCcaConditionsQuestion(businessCca),
    );
  if (rentalIncome?.cca) {
    const classes = rentalIncome.cca.classes.map((row) => ({ ...row, sales: row.dispositions ? row : undefined }));
    add(
      'rentalIncome',
      'rentalCcaConditionsQuestion.' + examples.indexOf(example) + '.example',
      cca.rentalCcaConditionsQuestion({
        ...rentalIncome.cca,
        classes,
        coOwned:
          !!rentalIncome.ownershipPercent ||
          !!rentalIncome.additionalProperties?.some((row) => row.ownershipPercent),
      }),
    );
  }
  if (selfEmployment)
    add(
      'selfEmployment',
      'selfEmploymentConditionsQuestion.' + examples.indexOf(example) + '.example',
      s.selfEmploymentConditionsQuestion(selfEmployment, []),
    );
  if (businessVehicle)
    add(
      'businessVehicle',
      'businessVehicleConditionsQuestion.example',
      modules.businessVehicle.businessVehicleConditionsQuestion(businessVehicle),
    );
  if (rentalIncome)
    add('rentalIncome', 'rentalConditionsQuestion.example', r.rentalConditionsQuestion(rentalIncome));
}
const federal = JSON.parse(readFileSync('data/2025/federal.json')).values;
fields.t4eSlips.repeat.box7 = [federal.eiNoRepaymentRate.rate, federal.eiRepaymentRate.rate];
// Precompute the dates for the two conditional benefit questions from the engine's question helpers.
const dates = [];
for (let year = 2006; year <= 2009; year++)
  for (let month = 1; month <= 12; month++) {
    const birth = { birthYear: year, birthMonth: month };
    const request = { stable: true, cgeb: 'yes', ccb: 'yes' };
    const person = { ...birth, maritalStatus: 'single' };
    const child = modules.benefits.childQuestions({ ...birth, cgeb: true, ccb: true }, request, {
      ...person,
      birthYear: 1990,
    });
    const household = modules.benefits.householdQuestions(person, request);
    dates.push({ date: year + '-' + String(month).padStart(2, '0'), ...child, ...household });
  }
const benefitDates = {
  under19: dates.find((d) => d.under19Exception).date,
  ccb: dates.find((d) => d.ccb).date,
  cgeb: dates.find((d) => d.cgeb).date,
  first: dates.filter((d) => d.birthdayOnFirst).map((d) => d.date),
};
const deathReason = modules.pensions.pensionFromSpouseDeath.reasons(true, 'pensionFromSpouseDeath')[0].message;
const cppDeath = modules.seniors.t4aP.reasons({ box18: 1 }, 't4aP')[0].message;
const slipStops = {};
for (const [file, key, flag] of [
  ['t4a', 't4aSlips', 'hasOtherBoxes'],
  ['t5013', 't5013Slips', 'hasOtherBoxesOrCodes'],
  ['t3', 't3Slips', 'hasOtherBoxesOrCodes'],
  ['t4rsp', 't4rspSlips', 'hasOtherAmounts'],
  ['eiSocialBenefits', 't4eSlips', 'hasStoppingBoxes'],
  ['eiSocialBenefits', 't5007Slips', 'box11NeedsReview'],
]) {
  slipStops[key] = modules[file][key].reasons([{ [flag]: true }], key, { birthYear: 1990 })[0].message;
}
const personal = 'livedOutsideSaskatchewanAtEndOf2024';
assert.deepEqual(
  [personal, ...sections.flatMap((group) => group.ids)].sort(),
  Object.keys(checks).sort(),
  'Every question needs exactly one route',
);
// The compiler sorts mapped types by property name. Restore the printed row order.
const order = {
  'selfEmployment.goodsSold': s.goodsKeys,
  'selfEmployment.homeOffice': s.homeKeys,
  'selfEmployment.expenses': s.costKeys,
  'rentalIncome.expenses': r.expenseKeys,
  rentalIncome: [
    'grossRents',
    'otherIncome',
    'expenses',
    'personalPortion',
    'ownershipPercent',
    'coOwnerExpenses',
    'minimumTaxCarryingCharges',
    'additionalProperties',
    'cca',
  ],
  donations: modules.donations.DONATION_FIELDS,
  movingExpenses: ['oldHomeToNewWorkKm', 'newHomeToNewWorkKm', ...modules.movingExpenses.costs],
  businessVehicle: [
    'businessKm',
    'totalKm',
    'fuel',
    'interest',
    'insurance',
    'licence',
    'maintenance',
    'lease',
    'electricity',
    'other',
    'parking',
    'supplementaryInsurance',
    'cca',
  ],
  employmentExpenses: [
    'method',
    'legalFees',
    'accountingFees',
    'advertising',
    'meals',
    'entertainment',
    'vehicle',
    'lodging',
    'parking',
    'officeSupplies',
    'otherExpenses',
    'homeOffice',
  ],
  'employmentExpenses.vehicle': [
    'workKm',
    'totalKm',
    'fuel',
    'maintenance',
    'insurance',
    'licence',
    'other',
    'reimbursements',
  ],
  'employmentExpenses.homeOffice': [
    'utilities',
    'maintenance',
    'other',
    'employmentUsePercent',
    'relatedIncome',
    'relatedDeductions',
  ],
  pensionSplit: ['role', 'monthsTogether', 'splitAmount', 'taxDeducted', 'pensionAmountFromSplit'],
};
for (const [path, keys] of Object.entries(order)) {
  const type = path.split('.').reduce((schema, k) => schema[k], fields);
  assert(
    keys.every((k) => k in type),
    path,
  );
}
for (const kind of ['business', 'commission', 'farming']) {
  const farm = kind === 'farming';
  add(
    farm ? 'farming' : 'selfEmployment',
    'lateT4aConditionsQuestion.' + kind,
    s.lateT4aConditionsQuestion({
      lateT4a: { [farm ? 'farming' : 'selfEmployment']: { kind, method: 'accrual', t4aReportedEarlier: 1 } },
      t4aSlips: [{ [kind === 'commission' ? 'box020' : 'box048']: 1 }],
    }),
  );
}
for (const extra of [0, 1])
  add(
    'rentalIncome',
    'rentalConditionsQuestion.shared' + extra,
    r.rentalConditionsQuestion({
      ownershipPercent: 1,
      coOwnerExpenses: extra,
      expenses: filled(r.expenseKeys),
      otherIncome: 1,
      personalPortion: 1,
    }),
  );
// Generate the union of checks with and without a sale. Removing a feature
// from the helper input tells us exactly which lines require that feature.
const classRules = new Map();
function classCopy(page, key, rows, options) {
  const helper =
    page === 'rentalIncome' ? cca.rentalCcaConditionsQuestion : modules[page][page + 'ConditionsQuestion'];
  const copy = (classes, opts = options) => helper({ ...opts, classes });
  const full = copy(rows);
  add(page, key, full);
  const rules = new Map();
  const without = (trigger, transform, opts = options) => {
    const subset = copy(rows.map(transform).filter(Boolean), opts).split('\n');
    for (const line of full.split('\n').slice(1)) if (!subset.includes(line)) rules.set(line, trigger);
  };
  const sold = (row) => row.sales || row.dispositions?.length;
  if (rows.some(sold)) without('retained', (row) => sold(row) && row);
  without('opening', (row) => ({ ...row, openingUcc: 0 }));
  without('purchase', (row) => ({ ...row, additions: 0 }));
  if (page === 'rentalIncome') {
    without('buildingPurchase', (row) => (cca.equipment(row) ? row : { ...row, additions: 0 }));
    without('equipmentPurchase', (row) => (cca.equipment(row) ? { ...row, additions: 0 } : row));
    without('equipment', (row) => !cca.equipment(row) && row);
    without('buildingClaim', (row) => ({ ...row, claim: 0 }));
    without('land', (row) => row, { ...options, landAdditions: 0 });
    if (rows.some(sold))
      without('soldPurchase', (row) =>
        sold(row) ? { ...row, sales: { ...row.sales, hasPropertyAtYearEnd: true } } : row,
      );
  } else {
    for (const number of ['8', '12', '50'])
      without('purchase' + number, (row) => (row.class === number ? { ...row, additions: 0 } : row));
    if (page === 'farmCca') without('empty', (row) => ({ ...row, hasPropertyAtYearEnd: true }));
  }

  classRules.set(key, rules);
}
for (const coOwned of [true, false])
  for (const sale of [true, false]) {
    const rows = classes(numbers);
    if (sale) rows.push({ ...rows[0], sales: { dispositions: [{}], hasPropertyAtYearEnd: false } });
    classCopy('rentalIncome', 'rentalCcaConditionsQuestion.' + coOwned + '.' + sale, rows, {
      coOwned,
      landAdditions: 1,
    });
  }
const home = modules.homeSaleQuestions,
  agri = modules.agriPrograms;
for (const type of fields.homeSales.repeat.type)
  add('homeSales', 'saleConditions.' + type, home.saleConditions(type));
for (const kind of ['death', 'living'])
  for (const prefix of ['recent', 'early'])
    add('homeSales', kind + '.' + prefix, home.homeTransferQuestions(kind, [prefix === 'early' ? 1990 : 2020]));
add('homeSales', 'designationConditions.early', home.designationConditions([1990]));
for (const [page, obj] of Object.entries({
  minimumTaxCarryover: { minimumTaxQuestions: modules.minimumTaxCarryover.minimumTaxQuestions },
  rentalIncome: {
    coOwnerHelp: r.coOwnerHelp,
    rentalSaleHelp: modules.rentalSales.rentalSaleHelp,
    minimumTaxCarryingCharges: modules.minimumTaxCarryover.minimumTaxQuestions.minimumTaxCarryingCharges,
  },
  rdspRepayment: { RDSP_REPAYMENT: modules.rdspRepayment.RDSP_REPAYMENT },
  farming: {
    farmLossQuestion: modules.farming.farmLossQuestion,
    agriHelp: agri.agriHelp,
    t4aReportedEarlierQuestion: s.t4aReportedEarlierQuestion(false),
  },
  farmCca: { farmCcaHelp: modules.farmCca.farmCcaHelp },
  agriInvest: { agriInvestQuestion: modules.agriInvest.agriInvestQuestion },
  businessCca: { businessSaleHelp: modules.businessCca.businessSaleHelp },
  selfEmployment: {
    commissionMethodQuestion: s.commissionMethodQuestion,
    t4aReportedEarlierQuestion: s.t4aReportedEarlierQuestion(false),
    commissionEarlier: s.t4aReportedEarlierQuestion(true),
  },
}))
  for (const [key, value] of Object.entries(obj)) add(page, key, value);
for (const building of [true, false])
  add('rentalIncome', 'rentalSaleConditions.' + building, modules.rentalSales.rentalSaleConditions(building));
const programRows = {
  income: { 'Commodity sales': [agri.totalA], 'Other income': agri.otherIncome },
  expenses: {
    'Commodity purchases': [agri.totalC],
    'Allowable expenses': agri.allowable,
    'Other expenses': agri.nonAllowable,
  },
};
for (const method of ['cash', 'accrual'])
  add(
    'farming',
    'agriConditions.' + method,
    agri.agriConditionsQuestion(
      {
        method,
        income: filled(agri.otherIncome.map((x) => x[0])),
        expenses: filled([...agri.allowable, ...agri.nonAllowable].map((x) => x[0])),
        inventory: method === 'cash' ? {} : null,
        homeOffice: {},
      },
      [{ box048: 1 }],
    ),
  );
for (const page of ['farmCca', 'businessCca'])
  for (const days of [365, 100])
    for (const sale of [true, false]) {
      const rows = classes(fields[page].classes.repeat.class);
      if (sale) rows[0].dispositions = [{ proceeds: 1 }];
      classCopy(
        page,
        page + 'ConditionsQuestion.' + (days === 365 ? 'full' : 'partial') + (sale ? '.sale' : ''),
        rows,
        { days },
      );
    }
// Ask the engine for the complete set of farm building statements, then
// tag the lines added by a particular answer or class for the offline preview.
const buildingClasses = modules.farmBuildings.buildingClasses;
const buildingRules = new Map();
for (const days of [365, 100])
  for (const mixed of [false, true]) {
    const key = 'farmBuildingChecks.' + (days === 365 ? 'full' : 'partial') + (mixed ? '.mixed' : '');
    const sale = { yearAcquired: 2025, proceeds: 1, capitalCost: 10 };
    const rows = buildingClasses.map((number) => ({
      class: number,
      openingUcc: 10,
      additions: 10,
      classCapitalCost: null,
      hasPropertyAtYearEnd: false,
      dispositions: [sale, sale],
    }));
    if (mixed)
      rows.push({ class: '8', openingUcc: 1, additions: 0, hasPropertyAtYearEnd: false, dispositions: [{}] });
    const copy = (list, acquisition = 'inheritedThisYear') =>
      modules.farmCca.farmCcaConditionsQuestion({ days, classes: list }, acquisition).split('\n');
    const all = copy(rows);
    add('farmCca', key, all);
    const rules = new Map();
    const without = (tag, subset) => {
      for (const line of all) if (!subset.includes(line)) rules.set(line, tag);
    };
    without('purchase', copy(rows.map((row) => ({ ...row, additions: 0 }))));
    without('empty', copy(rows.map((row) => ({ ...row, hasPropertyAtYearEnd: true }))));
    without('special', copy(rows, 'ordinary'));
    without('inherited', copy(rows, 'special'));
    if (mixed)
      without('equipmentSale', copy(rows.map((row) => (row.class === '8' ? { ...row, dispositions: [] } : row))));
    // Isolate the Calculation A statements by changing only the price.
    // An ordinary acquisition also removes the limited-cost line per class.
    const highPrice = { ...sale, proceeds: sale.capitalCost };
    const ordinary = copy(rows, 'ordinary');
    without(
      'earlier',
      copy(rows.map((row) => (row.class === '8' ? row : { ...row, dispositions: [highPrice, highPrice] }))),
    );
    for (const line of all) {
      const heading = /^- Class (\d+)\. /.exec(line);
      if (heading) rules.set(line, (ordinary.includes(line) ? 'timing' : 'limited') + heading[1]);
    }
    buildingRules.set(key, rules);
  }
const farmGroups = farmCopy(modules.farming, fields.farming, add);
// The grouped notes must contain the exact clauses once, even when several triggers coincide.
for (const method of fields.farming.method) {
  const full = {
    method,
    income: filled(Object.keys(fields.farming.income)),
    expenses: filled(Object.keys(fields.farming.expenses)),
    inventory: {},
    homeOffice: filled(s.homeKeys),
  };
  const expected = modules.farming.farmingConditionsQuestion(full, [{ box048: 1 }]).split('\n');
  const grouped = Object.entries(prompts.farming)
    .filter(
      ([key]) =>
        key.startsWith('farmingConditionsQuestion.') &&
        !key.endsWith(method === 'cash' ? '.accrual' : '.cash') &&
        !key.endsWith(method === 'cash' ? '.earlierFees' : '.box048'),
    )
    .flatMap(([, text]) => text.split('\n'));
  assert.deepEqual(grouped.sort(), expected.sort(), 'Farm confirmation clauses differ from engine');
}
const northernStops = Object.fromEntries(
  modules.northernResidents.northernResidents
    .reasons(
      {
        qualifies: true,
        additionalDaysA: 1,
        travellers: [{ method: 'benefit', trips: [{ amount: 1, medical: true }] }],
      },
      'northernResidents',
    )
    .map((r) => [r.field, r.message]),
);
// Compare one line at a time so shared conditions appear once for any qualifying amount.
const agriRules = new Map();
for (const method of ['cash', 'accrual']) {
  const lines = (data = {}, slips = []) =>
    agri.agriConditionsQuestion({ method, income: {}, expenses: {}, ...data }, slips).split('\n');
  const base = lines();
  const record = (key, data, slips) => {
    for (const line of lines(data, slips))
      if (!base.includes(line)) {
        const keys = agriRules.get(line) ?? new Set();
        keys.add(key);
        agriRules.set(line, keys);
      }
  };
  record('box048', {}, [{ box048: 1 }]);
  record('inventory', { inventory: {} });
  record('homeOffice', { homeOffice: {} });
  for (const [group, sets] of Object.entries(programRows))
    for (const [code] of Object.values(sets).flat()) record(group + '.' + code, { [group]: { [code]: 1 } });
}
const [commission] = modules.employmentExpenses.employmentExpenseGroups({ method: 'commission' });
add('employmentExpenses', 'EMPLOYMENT_EXPENSE_GROUPS.' + commission.title, commission.statements);
const employmentCosts = Object.fromEntries(
  modules.employmentExpenses.EMPLOYMENT_EXPENSE_GROUPS.map((g) => [g.title, g.keys]),
);
const rentalRules = rentalTriggers(r);
// Ask the same wording helper with one cost at a time. If two costs
// introduce the same line it remains one check with two possible triggers.
const businessRules = new Map();
for (const kind of fields.selfEmployment.kind) {
  const lines = (extra = {}, slips = []) =>
    s.selfEmploymentConditionsQuestion({ kind, expenses: {}, ...extra }, slips).split('\n');
  const basic = lines();
  const record = (key, extra, slips) => {
    for (const line of lines(extra, slips))
      if (!basic.includes(line)) {
        const triggers = businessRules.get(line) ?? new Set();
        triggers.add(key);
        businessRules.set(line, triggers);
      }
  };
  for (const [group, keys] of Object.entries({
    goodsSold: s.goodsKeys,
    expenses: s.costKeys,
    homeOffice: s.homeKeys,
  }))
    for (const k of keys) record(group + '.' + k, { [group]: { [k]: 1 } });
  for (const k of ['otherIncome', 't4aReportedEarlier']) record(k, { [k]: 1 });
  record('box048', {}, [{ box048: 1 }]);
  for (const method of ['cash', 'accrual'])
    record('box020.' + method, { commissionMethod: method }, [{ box020: 1 }]);
}
const confirmations = {};
for (const [page, set] of Object.entries(prompts))
  for (const [key, text] of Object.entries(set)) {
    const plan = confirmation(
      key,
      text,
      rentalRules,
      agriRules,
      businessRules,
      classRules.get(key),
      buildingRules.get(key),
    );
    if (plan) (confirmations[page] ??= {})[key] = plan;
  }
const partnershipPlan = confirmations.t5013Slips.t5013ConditionsQuestion;
for (const part of partnershipPlan.parts) {
  for (const [line, name] of extraLines) if (line.includes(part[0])) part[2] = 'partnership:' + name;
}
const declined = checkInput({
  ...NO_ENTRIES,
  taxYear: 2025,
  birthYear: 1980,
  birthMonth: 6,
  maritalStatus: 'single',
  hasDependants: false,
  residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(checks).map((id) => [id, false])),
  t5013Slips: [{ box002: '0', box128: '1.00', hasOtherBoxesOrCodes: false }],
  t5013Conditions: false,
});
assert.equal(declined.status, 'unsupported');
const parcel = {
  path: 'farmLandSales',
  yearAcquired: 2020,
  qualified: 'unsure',
  use: 'unsure',
  meetsConditions: false,
};
const pension = { country: 'USA', kind: 'socialSecurity', amount: 1, meetsConditions: true, longTerm: null };
const newStops = [
  ...[
    { yearAcquired: 1900, landSale: 1 },
    { yearAcquired: 2020, landSale: 1, qualified: 'unsure' },
  ].map((s) => modules.farmBuildings.buildingReason({ class: '1', dispositions: [s] }, 'farmCca')),
  modules.farmBuildings.buildingReason({ class: '1', dispositions: [] }, 'farmCca'),
  modules.farmCca.farmCca.reasons(
    {
      classes: [
        {
          class: '1',
          classCapitalCost: null,
          dispositions: [{ yearAcquired: 2000, landSale: 1, qualified: 'yes' }],
        },
      ],
      meetsConditions: false,
    },
    'farmCca',
    {},
  )[0],
  ...declined.reasons,
  ...modules.t5013.t5013Slips.reasons(
    [{ box002: '2', box003: 'USA', box146: 1, box105: null, box106: null, box104: null, box107: null }],
    't5013Slips',
    { birthYear: 1980 },
  ),
  ...modules.farmLandSales.farmLandSales.reasons([parcel], 'farmLandSales', {}),
  ...['unsure', null].flatMap((history) =>
    modules.farmLandSales.capitalGainsDeduction.reasons(
      { history, claimed: null, meetsConditions: false },
      'capitalGainsDeduction',
    ),
  ),
  ...modules.foreignPensions.foreignPensions.reasons(
    [pension, { ...pension, meetsConditions: false }, { ...pension, kind: 'other', exemptAmount: null }],
    'foreignPensions',
  ),
  ...modules.foreignPensions.foreignPensionReasons({
    foreignPensions: [{ ...pension, kind: 'other', exemptAmount: 0, sourceExempt: null }],
    t5013Slips: [],
    t3Slips: [],
    t5Slips: [],
    foreignIncome: [{ country: 'USA', taxPaid: 1 }],
  }),
];
const linkedStops = [1, 3].map(
  (proceeds) =>
    modules.farmLandSales.farmLandSales.reasons(
      [{ ...parcel, path: 'farmLandSales[0]', use: 'farm', qualified: 'no', proceeds, adjustedCostBase: 2 }],
      'farmLandSales',
      {
        farmCca: {
          classes: [
            {
              class: '1',
              openingUcc: 10,
              additions: 0,
              classCapitalCost: null,
              dispositions: [{ landSale: 1, proceeds: 1, capitalCost: 10 }],
            },
          ],
        },
      },
    )[0].message,
);
const data = {
  linkedStops,
  buildingFirstYear: JSON.parse(readFileSync('data/2025/federal.json', 'utf8')).values.equipmentSaleFirstYear
    .multiplier,
  noScreenYet,
  buildingClasses,
  entryStops: Object.fromEntries(newStops.map((r) => [r.code, r.message])),
  earlierGains: modules.farmLandSales.earlierGains,
  confirmations,
  programRows,
  employmentCosts,
  programStop: modules.farming.farming.reasons({ agriPrograms: true }, 'farming')[0].message,
  farmGroups,
  northernStops,
  farmStops: [{ agriPrograms: true, method: 'cash', meetsConditions: false }, { meetsConditions: false }].map(
    (entry) => modules.farming.farming.reasons(entry, 'farming')[0].message,
  ),
  withdrawalStop: modules.t4fhsa.withdrawalReasons([{ box24: 1 }], 'fhsa')[0].message,
  supportsUrl: modules.disabilitySupports.DISABILITY_SUPPORTS_URL,
  supportsStop: modules.disabilitySupports.disabilitySupports.reasons(
    { meetsConditions: false },
    'disabilitySupports',
  )[0].message,
  homeKeys: s.homeKeys,
  order,
  sections,
  topics,
  minorFrom: 2025 - modules.t4.ADULT_AGE + 1,
  cppDeath,
  slipStops,
  benefitDates,
  deathReason,
  statusReason: modules.partner.statusChangedIn2025.reasons(true, 'statusChangedIn2025')[0].message,
  groups,
  titles,
  fields,
  prompts,
  checks,
  examples,
  excluded,
  stops,
  info: modules.t4.INFO_BOXES,
};
const output = (path, text) => {
  const file = 'ui/design/' + path;
  if (process.argv.includes('--check'))
    assert(readFileSync(file, 'utf8') === text, 'Stale ' + file + ' — run node ui/design/generate.mjs');
  else writeFileSync(file, text);
};
output(
  'preview.js',
  '// Generated by generate.mjs. Do not edit.\nconst preview = ' + JSON.stringify(data, null, 2) + ';\n',
);
const rows = [];
const row = (id, screen, when) => {
  if (id.startsWith('farmLinked.')) {
    const [, special, split, loss] = id.split('.');
    screen = 'Farm land · Sale conditions';
    when = [
      'Linked building',
      special === 'true' ? 'gift or inheritance' : 'ordinary acquisition',
      split === 'true' ? 'price reallocated' : 'no reallocation',
      loss === 'true' ? 'loss' : 'no loss',
    ].join(' · ');
  }
  if (id.startsWith('farmBuildingChecks.')) {
    screen = 'Farm depreciation conditions';
    when = [
      'Building sold',
      id.includes('.full') ? 'full year' : 'short year',
      id.endsWith('.mixed') ? 'with equipment' : 'buildings only',
    ].join(' · ');
  }
  if (/^(farmBuildingQuestions|farmCca\.classes)\./.test(id)) {
    const key = id.split('.').at(-1);
    const step = {
      sales: 'Land and ownership',
      landSale: 'Land and ownership',
      parcelHelp: 'Land and ownership',
      yearAcquired: 'Land and ownership',
      capitalCost: 'Price and costs',
      proceeds: 'Price and costs',
      sellingExpenses: 'Price and costs',
      qualified: 'Farm property test',
      specialAcquisition: 'How you acquired the property',
      inheritedThisYear: 'How you acquired the property',
      hasPropertyAtYearEnd: 'Year-end amounts',
      classCapitalCost: 'Year-end amounts',
      help: 'Farm depreciation class',
    }[key];
    if (step) {
      screen = 'Farm depreciation · ' + step;
      when =
        {
          landSale: 'Building sale · only parcel selected automatically',
          inheritedThisYear: 'Gift or inheritance',
          classCapitalCost: 'Property kept, positive balance or additions and sale below cost',
          hasPropertyAtYearEnd: 'Each class',
        }[key] ||
        (/^(capitalCost|proceeds|sellingExpenses)$/.test(key) && id.startsWith('farmCca.')
          ? 'Each building or equipment sale'
          : 'Building sold with land');
    }
  }
  if (/^(capitalGainsDeduction|deductionQuestions)(\.|$)/.test(id)) {
    screen = /\.(claimed|meetsConditions)$/.test(id) ? 'Farm land · The claim' : 'Farm land · Earlier deductions';
    if (id === 'capitalGainsDeduction') {
      screen = 'Farm land · The claim';
      when = 'Qualified farm land or building';
    }
  }
  if (/^farmLand(Questions|Sales)\./.test(id)) screen = 'Farm land · The sale';
  if (/^farmLand(Conditions|Loss|Sales\.repeat\.meetsConditions)/.test(id)) screen = 'Farm land · Sale conditions';
  if (/^(farmLandQuestions|farmLandSales)\.(repeat\.)?(use|qualified)$/.test(id))
    screen = 'Farm land · How the land was used';
  if (/^(foreignPensions\.repeat|FOREIGN_PENSION_QUESTIONS)\./.test(id)) {
    const key = id.split('.').at(-1);
    screen =
      'Foreign pension · ' +
      ({
        longTerm: 'U.S. Social Security',
        exemptAmount: 'Tax treaty',
        sourceExempt: 'Tax treaty',
        meetsConditions: 'Payment conditions',
      }[key] || 'Country and payments');
  }
  if (id.startsWith('homeSales.repeat.') || id.startsWith('HOME_SALE_QUESTIONS.')) {
    const key = id.split('.').at(-1);
    screen =
      'Home sale · ' +
      ({
        yearTransferred: 'Transfer date',
        rolloverConfirmed: 'Transfer conditions',
        principalYears: 'Earlier residence years',
        designatedYears: 'Principal residence',
        designationConfirmed: 'Residence conditions',
        meetsConditions: 'Sale conditions',
        yearAcquired: 'Ownership',
        type: 'Ownership',
        kind: 'Ownership',
        joint: 'Ownership',
        gainIsMine: 'Transfer date',
        held365Days: 'Time owned',
        lifeEvents: 'Time owned',
      }[key] || 'Price and costs');
  }
  if (id.startsWith('rentalIncome.') && !id.includes('cca.')) {
    screen =
      'Rental · ' +
      (id.endsWith('meetsConditions')
        ? 'Rental conditions'
        : id.includes('.expenses.')
          ? 'Operating or other rental expenses'
          : id.endsWith('.minimumTaxCarryingCharges')
            ? 'Rental sales and depreciation'
            : 'Rent and ownership');
  }
  if (id.startsWith('rentalIncome.cca.'))
    screen =
      'Rental · ' +
      (id.includes('.dispositions.')
        ? id.endsWith('.meetsConditions')
          ? 'Sale conditions'
          : id.includes('.land.') || /housingUnit|held365Days|lifeEvents/.test(id)
            ? 'Land and housing'
            : 'Price and costs'
        : id.endsWith('meetsConditions')
          ? 'Depreciation conditions'
          : /claim|landAdditions|hasPropertyAtYearEnd|rentalGroup|classCapitalCost/.test(id)
            ? 'Year-end amounts'
            : 'Rental property class');
  rows.push('| `' + id + '` | ' + screen + ' | ' + when + ' |');
};
const when = (id) =>
  id === 'about'
    ? 'Before the picker'
    : id === 'partner'
      ? 'Married or common-law'
      : Object.keys(groups).find((g) => id in groups[g]) + ' selection';
for (const id of SECTION_IDS) {
  if (Object.hasOwn(noScreenYet, id)) {
    assert(typeof noScreenYet[id] === 'string' && noScreenYet[id].trim());
    row(id, 'Not covered yet · ' + noScreenYet[id], 'Welcome and Your year');
    continue;
  }
  const page = attached[id] ?? id;
  row(
    id,
    id.startsWith('foreign') && id.endsWith('Conditions')
      ? 'Foreign income or T5'
      : id === 'pensionFromSpouseDeath'
        ? 'T4A, T4RIF or T4RSP'
        : titles[page],
    id === 't5013Conditions'
      ? 'Once across eligible slips with amounts'
      : id === 'pensionFromSpouseDeath'
        ? 'First selected pension slip'
        : id === 'eligibleDependantConditions'
          ? 'Eligible dependant selected for a child'
          : id.startsWith('foreign') && id.endsWith('Conditions')
            ? 'Foreign income selected or foreign boxes on T5'
            : when(page),
  );
}
for (const id of [
  'taxYear',
  'birthYear',
  'birthMonth',
  'maritalStatus',
  'hasDependants',
  'residentOfSaskatchewanAllYear',
])
  row(id, titles.about, id === 'taxYear' ? 'Fixed at 2025' : 'Before the picker');
function trigger(page, key, path = key) {
  if (page === 't5013Slips') {
    const id = key.split('.').at(-1);
    if (id === 't5013ConditionsQuestion')
      return 'Once for slips with amounts, partner code 0 or 1 and no other boxes. Statements follow the boxes entered.';
    if (id === 'joint') return 'Joint investments selected';
    if (id === 'treatyExempt') return 'Untaxed income and tax on another entry for the same country';
    if (path.includes('.foreign.')) return 'Each foreign country added';
    if (/^box10[4-9]$/.test(id)) return 'Limited partner · code 0';
    if (/^box11[06]$/.test(id)) return 'Non-active partner · code 1';
    return (
      {
        box147: 'Box 146 amount',
        box211Type: 'Box 211 amount',
        incomeForBox215: 'Box 215 amount',
        rentalCapitalGain: 'Box 151 amount and rental activity',
      }[id] || 'Each T5013'
    );
  }
  if (page === 'foreignPensions') {
    if (key.endsWith('.longTerm')) return 'U.S. Social Security only';
    if (key.endsWith('.sourceExempt'))
      return 'Other pension with a taxable part and foreign tax on income from the same country';
    if (key.endsWith('.exemptAmount')) return 'Pensions other than U.S. Social Security';
    return 'Each foreign pension';
  }
  if (page === 'capitalGainsDeduction' || key.startsWith('deductionQuestions.'))
    return /history$|claimed$|meetsConditions$/.test(key)
      ? 'Qualified farm land or building'
      : 'Yes to earlier amounts';
  if (page === 'farmLandSales')
    return key === 'farmLandLoss' ? 'When a parcel was sold at a loss' : 'Each parcel sold';
  if (key.startsWith('lateT4aConditionsQuestion')) return 'Prior-year T4A payment only, no current activity';
  if (key.startsWith('agriConditions.') || key === 'agriHelp') return 'AgriStability or AgriInvest · T1163';
  if (key === 'farmLossQuestion' || key === '.lossType') return 'Farm loss classification';
  if (key.includes('t4aReportedEarlier') || key === 'commissionEarlier')
    return 'Accrual method with T4A fees or commissions';
  if (page === 'homeSales') {
    if (path.endsWith('.gainIsMine')) return 'Transfer during the partner’s lifetime';
    if (path.includes('.spouseTransfer.') || /^(death|living)\./.test(key))
      return 'Home or share transferred by a partner';
    if (/designat/i.test(key)) return 'Principal residence years for a home or cottage';
    if (/held365Days|lifeEvents/.test(key)) return 'Home first owned in 2024 or 2025 · events after No';
    if (key.startsWith('saleConditions.')) return 'Property type · ' + key.split('.')[1];
    return 'One card per property sold';
  }
  if ((path.includes('.dispositions.') && page !== 'capitalGains') || key.startsWith('rentalSale'))
    return 'Sale in this class · land and housing questions for buildings';
  if (path.includes('.additionalProperties.')) return 'Additional rental group';
  if (key === '.coOwnerExpenses' || key.startsWith('rentalConditionsQuestion.shared'))
    return 'Rental ownership below 100%';
  if (key === '.joint' || key.startsWith('JOINT_ENTRY_HELP.'))
    return 'Joint investments and the corresponding slip or amount';
  if (key === '.spousal') return 'Partner and a T4RSP or T4RIF';
  if (path === 't4rifSlips.repeat.box24') return 'Spousal T4RIF';
  if (page === 'spousalPlan') return 'Partner and spousal RRSP or RRIF selection';
  if (path.includes('.study.')) return 'Child care and school attendance';
  if (page === 'employmentExpenses' && ['.advertising', '.entertainment', '.propertyTaxes'].includes(key))
    return 'Commission method';

  const part = key.split('.')[1];
  if (page === 'farming') {
    if (/^\d+$/.test(part)) return 'Amount on line ' + part;
    return (
      {
        agriPrograms: 'Before farm entry',
        farmProgramsQuestion: 'Before farm entry',
        farmIncomeHelp: 'Picker and income lines',
        grainHelp: 'Crops',
        farmInventoryHelp: 'Cash method',
        cash: 'Cash method',
        accrual: 'Accrual method',
        costs: 'Farm or home costs',
        inventory: 'Inventory entered',
        box048: 'T4A box 048',
        homeOffice: 'Farmhouse costs',
        current: 'Current farmhouse costs',
        other: 'Other home costs',
        carriedForward: 'Unused costs from 2024',
        mortgageInterest: 'Mortgage interest',
      }[part || key] || 'Farm outside AgriStability and AgriInvest'
    );
  }
  if (page === 'northernResidents')
    return (
      {
        qualifies: 'Before claiming days or travel',
        days: 'Qualifying period',
        daysA: 'Qualifying period',
        daysB: 'Qualifying period',
        additionalDaysA: 'Qualifying period',
        additionalDaysB: 'Qualifying period',
        board: 'Days with T4 box 31 or T4A box 124',
        additionalEligible: 'Additional days',
        person: 'Adding a traveller',
        method: 'Each traveller',
        trip: 'Each trip',
        attendant: 'Medical trip',
        travelEligible: 'Trips claimed',
        benefitsEligible: 'Taxable travel benefits',
        noMedicalOverlap: 'Medical trips',
      }[part] || when(page)
    );
  if (key === 'FHSA_ACTIVITY_QUESTION') return 'Last checks after FHSA or other plan selection';
  if (page === 'fhsa')
    return (
      {
        statement: 'Earlier opening',
        variableB2024: 'Earlier opening',
        carryforward2025: 'Earlier opening',
        annualLimitsPriorYears: 'Earlier opening',
        deductionsPriorYears: 'Earlier opening',
        unusedContributions: 'Earlier opening',
        slipBoxes: 'Each 2025 T4FHSA after Yes to withdrawals',
        firstQualifyingIn2024: 'Earlier opening and withdrawals with contributions',
        priorTaxableWithdrawal: 'Earlier opening and withdrawals',
        sameAddress: 'Box 20',
        contributionsAfterFirstQualifying: 'Qualifying withdrawal and contributions',
        contributions2024: 'First qualifying withdrawal in 2024',
        contributionsBeforeFirstQualifying2024: 'First qualifying withdrawal in 2024',
        participationRoom2025: 'Prior taxable withdrawal and contributions',
        unsure: 'Withdrawal guidance',
      }[part] || when(page)
    );
  if (key.endsWith('.example')) return 'Fixed example with these costs';
  if (
    key.startsWith('businessVehicleConditionsQuestion.') ||
    key.startsWith('businessCcaConditionsQuestion.') ||
    key.startsWith('selfEmploymentConditionsQuestion.')
  )
    return 'For ' + key.slice(key.indexOf('.') + 1);
  if (key.startsWith('rentalCcaFieldHelp')) return 'Rental instructions, class ' + key.split('.')[1];
  if (key.startsWith('VOLUNTEER_HOURS')) return 'For ' + key.split('.')[1];
  if (key.startsWith('CWB_PARTNER')) return 'Workers benefit with a partner';
  if (page === 'pensionSplit' && key.endsWith('.monthsTogether')) return 'Transferring partner';
  if (page === 'pensionSplit' && /taxDeducted|pensionAmountFromSplit/.test(key)) return 'Receiving partner';
  if (page === 'benefits') {
    const field = key.split('.')[1];
    return (
      {
        stable: 'First benefit question',
        partnerSplitIncome: 'Partner and either benefit',
        cgebPartner: 'Partner and groceries benefit',
        newcomerInfo: 'Groceries benefit requested',
        under19Exception: 'Single, groceries benefit, age exception',
        children: 'Either benefit requested',
        disabilityTaxCredit: 'Child included for child benefit',
        birthdayOnFirst: 'Child turning 19 in a payment month',
        couple: 'Stable household with partner',
        single: 'Stable household without partner',
      }[field] || 'For each listed child'
    );
  }
  return when(page);
}
for (const [page, items] of Object.entries(prompts))
  for (const key of Object.keys(items))
    row(
      key,
      key === 'SPOUSE_DEATH_QUESTION' ? 'T4A, T4RIF or T4RSP' : titles[page],
      key === 'SPOUSE_DEATH_QUESTION' ? 'First selected pension slip' : trigger(page, key),
    );
function mapFields(page, type, path = page) {
  if (typeof type !== 'object' || Array.isArray(type)) return;
  for (const [key, value] of Object.entries(type)) {
    const name = path + '.' + key;
    if (typeof value === 'object' && !Array.isArray(value) && typeof (value.repeat ?? value) === 'object')
      mapFields(page, value.repeat ?? value, name);
    else {
      const group = path.split('.').at(-1);
      const label = Object.entries(farmGroups[group] || {}).find(([, rows]) => rows.some(([n]) => n === key))?.[0];
      row(
        name,
        titles[page],
        label
          ? prettyGroup(label) + (key === '9937' || key === '9938' ? ' · cash only' : '')
          : trigger(
              page,
              '.' +
                ({
                  travellers: 'person',
                  trips: 'trip',
                  board: 'board',
                  slips: 'slipBoxes',
                  inventory: 'farmInventoryHelp',
                  homeOffice: 'homeOffice',
                }[group] ?? key),
              name,
            ),
      );
    }
  }
}
function prettyGroup(s) {
  return s === 'programPayments' ? 'Program payments' : s[0].toUpperCase() + s.slice(1);
}
for (const [group, sets] of Object.entries(programRows))
  for (const [name, rows] of Object.entries(sets))
    for (const [code] of rows)
      row('T1163.' + group + '.' + code, titles.farming, 'AgriStability or AgriInvest · ' + name);
mapFields('capitalGainsDeduction', fields.capitalGainsDeduction);
for (const page of Object.keys(titles).slice(1)) mapFields(page, fields[page]);
row(
  'medicalExpenses.wageLossPlanIncome',
  titles.disabilitySupports,
  'T4 pay without a separate medical expenses screen',
);
row('medicalExpenses.expenses', titles.disabilitySupports, 'T4 pay without a separate medical expenses screen');
row('questions.' + personal, titles.about, 'Before the picker');
const flags = {
  optionBoxes: 'T4 stock option boxes',
  rdspBox: 'T4A box 131',
  childDisability: 'child disability claim',
  workersChild: 'eligible dependant for the workers benefit',
  always: 'Everyone',
  work: 'work income',
  investments: 'investments',
  dividendIncome: 'dividends',
  minor: 'under 18',
  t5Dividends: 'T5 dividends',
  t5Gain: 'T5 box 18',
  partnershipGain: 'T5013 box 151',
  foreignBoxes: 'foreign investment boxes',
  eligibleChild: 'eligible dependant claim for a child',
  childAmount: 'Saskatchewan child claim',
  awardBox: 'T4A box 105',
  payrollGift: 'T4 box 46',
  partnerClaim: 'partner claim',
  partnerCare: 'partner caregiver claim',
};
for (const { title, when, ids } of sections) {
  const label = when
    .split(' ')
    .map((term) =>
      term
        .split('+')
        .map((id) => {
          const name = titles[id] || topics[id] || flags[id];
          assert(name, 'Unknown trigger ' + id);
          return name;
        })
        .join(' and '),
    )
    .join(' or ');
  for (const id of ids) row('questions.' + id, 'Last checks · ' + title, label);
}

const marker = '<!-- coverage -->';
output(
  'README.md',
  readFileSync('ui/design/README.md', 'utf8').split(marker)[0] +
    marker +
    '\n\n| Entry or question | Screen | When |\n| --- | --- | --- |\n' +
    rows.join('\n') +
    '\n',
);
console.log(
  SECTION_IDS.length,
  'sections,',
  Object.keys(checks).length,
  'scope checks,',
  rows.length,
  'mapped rows',
);
