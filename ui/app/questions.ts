// Only wording, field paths and entry problems leave this module. In particular,
// a temporary answer used to read a confirmation cannot become an estimate.
import { Reader } from '../../engine/input/reader';
import { SECTION_IDS, SECTIONS, type SectionValues } from '../../engine/input/sections';
import type { Problem, TaxInput } from '../../engine/input/types';
import { MARITAL_STATUSES } from '../../engine/input/types';
import { childQuestions, householdQuestions } from '../../engine/input/sections/benefits';
import { BENEFIT_QUESTIONS, ccbChildConditions, ccbConditions, cgebChildConditions, cgebConditions } from '../../engine/input/sections/benefit-questions';
import { businessCcaConditionsQuestion } from '../../engine/input/sections/businessCca';
import { businessVehicleConditionsQuestion } from '../../engine/input/sections/businessVehicle';
import { clergyFollowUpQuestions } from '../../engine/input/sections/clergyResidence';
import { employmentExpenseGroups, EMPLOYMENT_EXPENSES_QUESTION } from '../../engine/input/sections/employmentExpenses';
import { farmCcaConditionsQuestion } from '../../engine/input/sections/farmCca';
import { farmEntry, farmingConditionsQuestion } from '../../engine/input/sections/farming';
import { isLinked, isBuilding } from '../../engine/input/sections/farmBuildings';
import { farmLandQuestions } from '../../engine/input/sections/farmLandQuestions';
import { checkFarmLand } from '../../engine/input/sections/farmLandSales';
import { buildingPrompts, linkedLandConditions } from '../../engine/input/sections/farmBuildingQuestions';
import { checkForeignIncome, FOREIGN_INCOME_QUESTION, FOREIGN_TAX_QUESTION, TREATY_EXEMPT_QUESTION } from '../../engine/input/sections/foreignIncome';
import { pensionTaxPrompts } from '../../engine/input/sections/foreignPensionTax';
import { FOREIGN_PENSION_QUESTIONS, pensionCreditCountries, usSocialSecurity } from '../../engine/input/sections/foreignPensions';
import { designationConditions, homeTransferQuestions, saleConditions } from '../../engine/input/sections/homeSaleQuestions';
import { JOINT_INVESTMENT_QUESTION, needsJointAnswer } from '../../engine/input/sections/jointInvestments';
import { movingWorkQuestion } from '../../engine/input/sections/movingExpenses';
import { rentalCcaConditionsQuestion, rentalCcaFieldHelp } from '../../engine/input/sections/rentalCca';
import { rentalConditionsQuestion, rentalPath } from '../../engine/input/sections/rentalIncome';
import { rentalSaleConditions } from '../../engine/input/sections/rentalSales';
import { businessEntry, lateT4aConditionsQuestion, selfEmploymentConditionsQuestion, t4aReportedEarlierQuestion } from '../../engine/input/sections/selfEmployment';
import { supportConditionsQuestion } from '../../engine/input/sections/supportPayments';
import { checkT3, t3ConditionsQuestion } from '../../engine/input/sections/t3';
import { needsT5013Answer } from '../../engine/input/sections/t5013';
import { t5013ConditionsQuestion } from '../../engine/input/sections/t5013Questions';
import { VOLUNTEER_HOURS_QUESTIONS } from '../../engine/input/sections/volunteer';

export { QUESTIONS } from '../../engine/input/scope';
// These also work before the whole benefits entry can be read.
export { buildingPrompts, childQuestions, householdQuestions };

export type Questions = {
  kind: 'questions';
  prompts: Record<string, string>;
  problems: Problem[];
};
// For these two engine prompts the checklist uses each bullet verbatim.
// The heading and the loss guide with its numbered examples are help only.
export function farmConfirmation(questions: Questions, path: 'farmCca.meetsConditions' | `farmLandSales.${number}.meetsConditions`) {
  const prompt = questions.prompts[path];
  if (!prompt) return;
  const statements = prompt.split('\n')
    .filter(line => line.startsWith('- ') && line !== '- For equipment sales only' && !line.startsWith('- Check Guide T4037'))
    .map(line => line.slice(2));
  return { path, prompt, statements };
}

const dotted = (path: string) => path.replace(/\[(\d+)\]/g, '.$1');

export function wording(raw: Record<string, unknown>, problems: Problem[], includesHome: boolean | undefined,
  answers: Parameters<typeof buildingPrompts>[2]): Questions {
  const prompts: Record<string, string> = {};
  const ask = (path: string, text: string | readonly string[] | null | undefined) => {
    if (text?.length) prompts[dotted(path)] = typeof text === 'string' ? text : text.join('\n');
  };
  const reader = new Reader();
  const sections = Object.fromEntries(SECTION_IDS.map(id => {
    const value = SECTIONS[id].read(reader, raw[id], id, false);
    return [id, value];
  }));
  // A missing prerequisite is a question to finish, never a guessed amount.
  const birthYear = reader.integer(raw, 'birthYear', 1000, 2025, 'Check your birth year.');
  const birthMonth = reader.integer(raw, 'birthMonth', 1, 12, 'Check your birth month.');
  const maritalStatus = reader.choice(raw, 'maritalStatus', '', MARITAL_STATUSES);
  const result: Questions = { kind: 'questions', prompts, problems: [...problems, ...reader.problems] };
  if (!birthYear || !birthMonth || !maritalStatus || Object.values(sections).includes(undefined)) return result;
  // Each section above was read by the matching engine reader. The cross-section
  // helpers below read only section values and the year, never Last checks.
  const s = sections as SectionValues;
  const input = { ...s, taxYear: 2025, birthYear, birthMonth, maritalStatus } as TaxInput;
  const partner = !!s.partner;
  const b = s.benefits;
  if (b?.stable === true) {
    const children = b.children.length > 0;
    if (b.cgeb === 'yes') ask('benefits.newcomerInfo', BENEFIT_QUESTIONS.newcomerInfo);
    ask('benefits.ccb', ccbConditions(partner, children));
    ask('benefits.cgeb', cgebConditions(partner, children));
    const required = householdQuestions(input, b);
    for (const key of ['partnerSplitIncome', 'cgebPartner', 'under19Exception'] as const)
      if (required[key]) ask('benefits.' + key, BENEFIT_QUESTIONS[key]);
    b.children.forEach((child, i) => {
      const at = 'benefits.children.' + i + '.';
      const show = childQuestions(child, b, input);
      if (show.ccb) ask(at + 'ccb', ccbChildConditions(partner));
      if (show.cgeb) ask(at + 'cgeb', cgebChildConditions(partner));
      if (show.disabilityTaxCredit) ask(at + 'disabilityTaxCredit', BENEFIT_QUESTIONS.disabilityTaxCredit);
      if (show.birthdayOnFirst) ask(at + 'birthdayOnFirst', BENEFIT_QUESTIONS.birthdayOnFirst);
    });
  }
  const clergy = clergyFollowUpQuestions(s);
  ask('clergyResidence.ownedOrRented.partMonthsCount', clergy.partMonthsCount);
  ask('clergyResidence.homeOfficeOtherJob', clergy.homeOfficeOtherJob);
  if (s.volunteer) ask('volunteer.had200EligibleHours', VOLUNTEER_HOURS_QUESTIONS[s.volunteer.claim]);
  if (s.employmentExpenses) ask('employmentExpenses.meetsConditions', [EMPLOYMENT_EXPENSES_QUESTION,
    ...employmentExpenseGroups(s.employmentExpenses).flatMap(g => [g.title, ...g.statements])]);
  const expenses = !!s.employmentExpenses || s.t4Slips.some(slip => slip.box77);
  const tips = !!s.otherEmploymentIncome?.tips;
  const work = movingWorkQuestion(!!s.movingExpenses, expenses, tips);
  if (expenses) ask('movingExpenses.newWorkExpenses', work);
  if (tips) ask('movingExpenses.newWorkTips', work);
  if (s.supportPayments) ask('supportPayments.meetsConditions',
    supportConditionsQuestion(s.supportPayments.paid, s.supportPayments.received));

  const cross = new Reader();
  checkT3(cross, input);
  checkForeignIncome(cross, input);
  const land = new Reader();
  const stop = checkFarmLand(land, input);
  if (stop) result.problems.push({ field: stop.field, message: stop.message });
  result.problems.push(...land.problems);
  result.problems.push(...cross.problems);
  // Ask the engine which confirmations are needed, even after the person
  // answers them. Only remove the answers under test, never a slip or amount.
  const required = new Reader();
  checkT3(required, { ...input, t3Conditions: null });
  const withoutTreaty = <T>(entry: T) => ({ ...entry, treatyExempt: null });
  checkForeignIncome(required, {
    ...input, foreignIncomeConditions: null, foreignTaxConditions: null,
    t5Slips: s.t5Slips.map(withoutTreaty),
    t3Slips: s.t3Slips.map(withoutTreaty),
    foreignIncome: s.foreignIncome.map(withoutTreaty),
    t5013Slips: s.t5013Slips.map(slip => ({ ...slip, foreign: slip.foreign.map(withoutTreaty) })),
  });
  for (const { field, message } of required.problems) {
    if (field === 't3Conditions') ask(field, t3ConditionsQuestion(s.t3Slips));
    if (field === 'foreignIncomeConditions') ask(field, FOREIGN_INCOME_QUESTION);
    if (field === 'foreignTaxConditions') ask(field, FOREIGN_TAX_QUESTION);
    if (message === TREATY_EXEMPT_QUESTION) ask(field, message);
  }
  if (needsT5013Answer(input)) ask('t5013Conditions', t5013ConditionsQuestion(s.t5013Slips));
  if (needsJointAnswer(input)) ask('jointInvestmentConditions', JOINT_INVESTMENT_QUESTION);
  s.foreignPensions.forEach((p, i) => {
    if (!p.amount) return;
    const path = 'foreignPensions.' + i + '.';
    ask(path + 'taxPaid', FOREIGN_PENSION_QUESTIONS.taxPaid);
    ask(path + 'meetsConditions', FOREIGN_PENSION_QUESTIONS.meetsConditions);
    if (!p.meetsConditions) return;
    const key = usSocialSecurity(p) ? 'longTerm' : 'exemptAmount';
    ask(path + key, FOREIGN_PENSION_QUESTIONS[key]);
    const tax = pensionTaxPrompts(p);
    ask(path + 'eligibleTax', tax.eligibleTax);
    ask(path + 'taxConditions', tax.taxConditions);
  });
  for (const p of pensionCreditCountries(input)) ask(p.path + '.sourceExempt', FOREIGN_PENSION_QUESTIONS.sourceExempt);

  const selfEmployment = businessEntry(reader, s);
  const farming = s.farmCca || (!selfEmployment && (s.businessCca || s.businessVehicle))
    ? s.farming : farmEntry(s.farming);
  const late = lateT4aConditionsQuestion({ ...input, selfEmployment, farming, lateT4a: {
    ...(!selfEmployment && s.selfEmployment?.t4aReportedEarlier && { selfEmployment: s.selfEmployment }),
    ...(!farming && s.farming && 'method' in s.farming && s.farming.t4aReportedEarlier && { farming: s.farming }),
  } });
  if (s.selfEmployment) {
    const commission = s.selfEmployment.kind === 'commission';
    if (s.selfEmployment.commissionMethod !== 'cash' && s.t4aSlips.some(t => commission ? t.box020 : t.box048))
      ask('selfEmployment.t4aReportedEarlier', t4aReportedEarlierQuestion(commission));
    ask('selfEmployment.meetsConditions', late ?? selfEmploymentConditionsQuestion(s.selfEmployment, s.t4aSlips));
  }
  if (s.farming && 'method' in s.farming) {
    if (!s.farming.agriPrograms && s.farming.method === 'accrual' && s.t4aSlips.some(t => t.box048))
      ask('farming.t4aReportedEarlier', t4aReportedEarlierQuestion(false));
    ask('farming.meetsConditions', late ?? farmingConditionsQuestion(s.farming, s.t4aSlips));
  }
  const form = !s.farming ? 'T2125' : s.farming.agriPrograms ? 'T1163' : 'T2042';
  if (s.businessVehicle) ask('businessVehicle.meetsConditions', businessVehicleConditionsQuestion(s.businessVehicle, form));
  if (s.businessCca) ask('businessCca.meetsConditions', businessCcaConditionsQuestion(s.businessCca, form));
  const parcels = s.farmLandSales.filter(p => p.use === 'farm').map(p => Number(p.path.match(/\d+/)![0]) + 1);
  for (const p of s.farmLandSales) ask(p.path + '.structures', farmLandQuestions.structures);
  let acquisition: ReturnType<typeof buildingPrompts>['acquisition'] = 'special';
  let acquisitionKnown = true;
  if (s.farmCca) {
    const inherited = new Set<string>();
    for (const [i, row] of s.farmCca.classes.entries()) {
      if (!('classCapitalCost' in row) || !row.dispositions.length) continue;
      const at = 'farmCca.classes.' + i + '.';
      const choice = buildingPrompts(parcels, row, answers);
      acquisition = choice.acquisition;
      acquisitionKnown = answers?.specialAcquisition !== undefined &&
        (!answers.specialAcquisition || answers.inheritedThisYear !== undefined);
      const q = choice.questions;
      ask('farmCca.specialAcquisition', q.specialAcquisition);
      ask(at + 'classCapitalCost', q.classCapitalCost);
      ask(at + 'hasPropertyAtYearEnd', q.hasPropertyAtYearEnd);
      for (const sale of row.dispositions) {
        if (!isLinked(sale)) continue;
        const tagged = sale.structure && buildingPrompts(parcels, row, {
          ...answers, structure: true, wellEquipment: sale.structure === 'wellEquipment',
        }).questions;
        if (tagged && 'structure' in tagged) {
          ask(sale.path + '.structure', tagged.structure);
          ask(sale.path + '.wellEquipment', tagged.wellEquipment);
        }
        const item = tagged && !isBuilding(sale) ? tagged : q;
        if (item.inheritedThisYear) inherited.add(item.inheritedThisYear);
        for (const key of ['landSale', 'yearAcquired', 'capitalCost', 'proceeds', 'sellingExpenses', 'qualified'] as const)
          ask(sale.path + '.' + key, item[key]);
      }
    }
    ask('farmCca.inheritedThisYear', [...inherited]);
    if (acquisitionKnown) ask('farmCca.meetsConditions', farmCcaConditionsQuestion(s.farmCca, acquisition));
  }

  const rental = s.rentalIncome;
  if (rental) {
    [rental, ...rental.additionalProperties].forEach((r, i) => ask(rentalPath(i) + '.meetsConditions', rentalConditionsQuestion(r)));
    const cca = rental.cca;
    if (cca) {
      ask('rentalIncome.cca.includesHome', 'Does this rental include all or part of your current or former home?');
      if (includesHome !== undefined) ask('rentalIncome.cca.meetsConditions', rentalCcaConditionsQuestion(cca, includesHome));
      cca.classes.forEach((row, i) => {
        for (const [key, text] of Object.entries(rentalCcaFieldHelp(row.class, cca.coOwned)))
          ask('rentalIncome.cca.classes.' + i + '.' + key, text);
        for (const sale of row.sales?.dispositions ?? []) ask(sale.path + '.meetsConditions', rentalSaleConditions(row));
      });
    }
  }
  if (acquisitionKnown && !stop && !land.problems.length) {
    const conditions = linkedLandConditions(input, acquisition !== 'ordinary');
    s.farmLandSales.forEach((parcel, i) => ask(parcel.path + '.meetsConditions', conditions[i]));
  }
  for (const sale of s.homeSales) {
    const at = 'homeSales.' + sale.index + '.';
    const transfer = sale.spouseTransfer;
    const years = [...sale.designatedYears, ...transfer?.principalYears ?? []];
    if (transfer) {
      const q = homeTransferQuestions(transfer.kind, years);
      for (const [key, text] of Object.entries(q)) {
        if (key === 'gainIsMine' && transfer.kind !== 'living') continue;
        if (key === 'designationConfirmed' && !years.length) continue;
        const sub = ['kind', 'joint', 'yearTransferred', 'rolloverConfirmed', 'principalYears', 'gainIsMine', 'carriedCost'];
        ask(at + (sub.includes(key) ? 'spouseTransfer.' : '') + (key === 'carriedCost' ? 'adjustedCostBase' : key), text);
      }
    } else {
      ask(at + 'meetsConditions', saleConditions(sale.type));
      if (years.length) ask(at + 'designationConfirmed', designationConditions(years));
    }
  }
  return result;
}
