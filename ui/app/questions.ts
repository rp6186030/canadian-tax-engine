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
import { checkFarmLand } from '../../engine/input/sections/farmLandSales';
import { farmLandConditions } from '../../engine/input/sections/farmLandQuestions';
import { checkForeignIncome } from '../../engine/input/sections/foreignIncome';
import { FOREIGN_PENSION_QUESTIONS, pensionCreditCountries, usSocialSecurity } from '../../engine/input/sections/foreignPensions';
import { designationConditions, homeTransferQuestions, saleConditions } from '../../engine/input/sections/homeSaleQuestions';
import { JOINT_INVESTMENT_QUESTION, needsJointAnswer } from '../../engine/input/sections/jointInvestments';
import { movingWorkQuestion } from '../../engine/input/sections/movingExpenses';
import { equipment, rentalCcaConditionsQuestion, rentalCcaFieldHelp } from '../../engine/input/sections/rentalCca';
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
export { childQuestions, householdQuestions };

export type Questions = {
  kind: 'questions';
  prompts: Record<string, string>;
  problems: Problem[];
};
const dotted = (path: string) => path.replace(/\[(\d+)\]/g, '.$1');

export function wording(raw: Record<string, unknown>, problems: Problem[], includesHome: boolean): Questions {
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
  checkFarmLand(cross, input);
  result.problems.push(...cross.problems);
  if (s.t3Slips.length) ask('t3Conditions', t3ConditionsQuestion(s.t3Slips));
  if (needsT5013Answer(input)) ask('t5013Conditions', t5013ConditionsQuestion(s.t5013Slips));
  if (needsJointAnswer(input)) ask('jointInvestmentConditions', JOINT_INVESTMENT_QUESTION);
  s.foreignPensions.forEach((p, i) => {
    if (!p.amount || !p.meetsConditions) return;
    const key = usSocialSecurity(p) ? 'longTerm' : 'exemptAmount';
    ask('foreignPensions.' + i + '.' + key, FOREIGN_PENSION_QUESTIONS[key]);
  });
  for (const p of pensionCreditCountries(input)) ask(p.path + '.sourceExempt', FOREIGN_PENSION_QUESTIONS.sourceExempt);

  const selfEmployment = businessEntry(reader, s);
  const farming = s.farmCca ? s.farming : farmEntry(s.farming);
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
  if (s.farmCca) ask('farmCca.meetsConditions', farmCcaConditionsQuestion(s.farmCca));

  const rental = s.rentalIncome;
  if (rental) {
    [rental, ...rental.additionalProperties].forEach((r, i) => ask(rentalPath(i) + '.meetsConditions', rentalConditionsQuestion(r)));
    const cca = rental.cca;
    if (cca) {
      ask('rentalIncome.cca.meetsConditions', rentalCcaConditionsQuestion(cca, includesHome));
      cca.classes.forEach((row, i) => {
        for (const [key, text] of Object.entries(rentalCcaFieldHelp(row.class, cca.coOwned)))
          ask('rentalIncome.cca.classes.' + i + '.' + key, text);
        for (const sale of row.sales?.dispositions ?? []) ask(sale.path + '.meetsConditions', rentalSaleConditions(!equipment(row)));
      });
    }
  }
  for (const parcel of s.farmLandSales) ask(parcel.path + '.meetsConditions', farmLandConditions(parcel.gain < 0));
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
