// Only these all-of questions collect individual confirmations. Numbers refer to
// engine lines (zero is the question), or sentences for single-paragraph prompts.
// Examples, alternative ways to qualify and any-of questions are plain text.
const reviewed = {
  'FOREIGN_PENSION_QUESTIONS.meetsConditions': '1-4',
  'deductionQuestions.meetsConditions': '1 2',
  farmLandLoss: '1-9',
  farmLandConditions: '1-8',
  WAGE_LOSS_QUESTION: '1-4',
  JOINT_INVESTMENT_QUESTION: '1-5 8',
  'BUSINESS_INVESTMENT_LOSS_QUESTIONS.meetsConditions': '1 2 5 7-11 15',
  'CLERGY_QUESTIONS.amountsConfirmed': '1-5',
  'CLERGY_QUESTIONS.costsConfirmed': '1-3 5-12',
  'DEFERRED_SECURITY_OPTIONS_QUESTIONS.meetsConditions': '1-5',
  'RESTRICTED_FARM_LOSS_QUESTIONS.meetsConditions': '1 2',
  'SPOUSAL_PLAN_QUESTIONS.meetsConditions': '1 2',
  RDSP_REPAYMENT: '2 3',
  'saleConditions.home': '1-8 10-12',
  'saleConditions.personalLand': '1-8',
  'saleConditions.investmentLand': '1-8',
  'HOME_SALE_QUESTIONS.designationConfirmed': '1-4',
  'designationConditions.early': '1-4',
  'rentalSaleConditions.true': '1-10 12-15',
  'rentalSaleConditions.false': '1-9',
  'death.early.meetsConditions': '1-8 10-12',
  'death.early.rolloverConfirmed': '1-6',
  'death.early.designationConfirmed': '1-4',
  'death.recent.meetsConditions': '1-8 10-12',
  'death.recent.rolloverConfirmed': '1-6',
  'death.recent.designationConfirmed': '1-4',
  'living.early.meetsConditions': '1-8 10-12',
  'living.early.rolloverConfirmed': '1-6',
  'living.early.designationConfirmed': '1-4',
  'living.recent.meetsConditions': '1-8 10-12',
  'living.recent.rolloverConfirmed': '1-6',
  'living.recent.designationConfirmed': '1-4',

  ADOPTION_CONDITIONS_QUESTION: '1 2 4 5',
  'ADULT_CARE_QUESTIONS.eligibleDependantConditions': '1-5 9 10 13-15',
  'ADULT_CARE_QUESTIONS.meetsConditions': '2-4 6 9 13-15 17 19 20 22 24-26 30 32-34 37-40',
  'OTHER_DEPENDANT_QUESTIONS.otherDependantsConditions': '2-6 8-10 13-18',
  'BENEFIT_QUESTIONS.stable': '1 2',
  'BENEFIT_QUESTIONS.cgebPartner': '1-4',
  'ccbConditions.couple': '1-4',
  'ccbConditions.single': '1-3',
  'cgebConditions.couple': '1 2 5-7',
  'cgebConditions.single': '1 4-6',
  'ccbChildConditions.couple': '1 2 4',
  'ccbChildConditions.single': '1 2 4',
  'cgebChildConditions.couple': '1-7',
  'cgebChildConditions.single': '1-7',
  CWB_DEPENDANT_QUESTION: '1-4',
  CWB_CONDITIONS_QUESTION: '1-9',
  'CWB_PARTNER_QUESTIONS.isEligibleSpouse': '1 3-7',
  CAPITAL_GAINS_QUESTION: '1-4 8 9',
  'CHILD_CARE_QUESTIONS.meetsConditions': '1-8 10',
  'CHILD_DISABILITY_QUESTIONS.meetsConditions': '1 3-7 14 15 17 19-21 24-26 28 29',
  'CHILD_QUESTIONS.eligibleDependantConditions': '1-7',
  DISABILITY_CONDITIONS_QUESTION: '1 2 4',
  'DISABILITY_SUPPORTS_QUESTIONS.meetsConditions': '1 2 7-9',
  EDUCATOR_CONDITIONS_QUESTION: '1-8',
  EMPLOYEE_GST_CONDITIONS: '1-12',
  EMPLOYMENT_EXPENSES_QUESTION: '',
  FOREIGN_INCOME_QUESTION: '1-3',
  FOREIGN_TAX_QUESTION: '1-5',
  HOME_ACCESSIBILITY_CONDITIONS_QUESTION: '1-3',
  HOME_BUYERS_FEDERAL_CONDITIONS_QUESTION: '1-3 6',
  HOME_BUYERS_SK_CONDITIONS_QUESTION: '1-5',
  INVESTMENT_EXPENSES_QUESTION: '',
  MEDICAL_CONDITIONS_QUESTION: '1-6 9-12',
  MOVING_QUESTION: '1-24',
  MULTIGENERATIONAL_CONDITIONS_QUESTION: '1-20 22',
  'NET_CAPITAL_LOSS_QUESTIONS.meetsConditions': '6 7',
  'NON_CAPITAL_LOSS_QUESTIONS.meetsConditions': '2-4',
  'NORTHERN_QUESTIONS.additionalEligible': '1-3',
  'NORTHERN_QUESTIONS.travelEligible': '1-4',
  'NORTHERN_QUESTIONS.benefitsEligible': '1-5',
  OTHER_DUES_CONDITIONS_QUESTION: '1-4 9-12',
  TIPS_CONDITIONS_QUESTION: '2-8',
  'PARTNER_QUESTIONS.meetsConditions': '1 2',
  'PENSION_SPLIT_QUESTIONS.meetsConditions': '1-8',
  SK_FERTILITY_CONDITIONS_QUESTION: '1-10',
  SK_HOME_RENOVATION_CONDITIONS_QUESTION: '1-3 5-10',
  supportConditionsQuestion: '1-8',
  t5013ConditionsQuestion: '1-13',
  t3ConditionsQuestion: '1-3 5 6 9',
  AWARD_CONDITIONS: '2-11',
  WITHDRAWAL_CONDITIONS: '1-5',
  'VOLUNTEER_HOURS_QUESTIONS.firefighter': '1 2 5',
  'VOLUNTEER_HOURS_QUESTIONS.searchAndRescue': '1 2 5',
  'VOLUNTEER_HOURS_QUESTIONS.medicalFirstResponder': '1 2',
};
const segmenter = new Intl.Segmenter('en-CA', { granularity: 'sentence' });
const split = (text) => Array.from(segmenter.segment(text), (s) => s.segment.trim());
const matches = (ranges, i) =>
  ranges.split(' ').some((range) => {
    const [lo, hi = lo] = range.split('-').map(Number);
    return range && i >= lo && i <= hi;
  });
// The business helpers emit different lines for each combination of costs.
const businessHelp =
  /^(If unfinished work|Wages and benefits are|Advertising covers|Travel covers|Repairs cover|Office expenses are|Professional fees are|Management fees are|Direct wages cover|Accrual counts|Cash counts|Cash is allowed|Current expenses usually|I can deduct |I can include |CCA cannot |If the rental share changed|Before claiming CCA|If you were earning rent|The usual 50%|A vehicle bought to use|A pickup|Office costs are|Office expenses are)/;
// Additional statements within mixed lines, indexed as line.sentence.
// The other sentences in these lines are explanations or instructions.
const additional = {
  'FOREIGN_PENSION_QUESTIONS.meetsConditions': '1.1',
  'deductionQuestions.meetsConditions': '1.1 2.1',
  farmLandLoss: '1.1 2.1 2.2 3.1 4.1 5.1 6.4 7.1 8.1',
  farmLandConditions: '1.1 2.1 2.2 3.1 4.1 5.1 6.4 7.1 8.1',
  'ADULT_CARE_QUESTIONS.eligibleDependantConditions': '1.1 3.1 9.1',
  'ADULT_CARE_QUESTIONS.meetsConditions': '2.1 2.2 3.1 14.1 24.1 24.2 33.1 37.1',
  'OTHER_DEPENDANT_QUESTIONS.otherDependantsConditions': '3.1 4.1 5.1 13.1 14.1 14.2 16.1',
  CAPITAL_GAINS_QUESTION: '2.1',
  'CHILD_CARE_QUESTIONS.meetsConditions': '2.1',
  'CHILD_DISABILITY_QUESTIONS.meetsConditions': '4.1 20.1 24.1',
  'CHILD_QUESTIONS.eligibleDependantConditions': '4.1 5.1 6.1',
  'DISABILITY_SUPPORTS_QUESTIONS.meetsConditions': '1.1 7.1 8.1',
  EMPLOYEE_GST_CONDITIONS: '1.1 1.2 5.1 8.1 9.1 12.1',
  'EMPLOYMENT_EXPENSE_GROUPS.Everyone': '0.1 2.1',
  'EMPLOYMENT_EXPENSE_GROUPS.Contract and T2200': '0.1 1.1',
  'EMPLOYMENT_EXPENSE_GROUPS.Legal or accounting fees': '0.1',
  'EMPLOYMENT_EXPENSE_GROUPS.Work travel': '0.1',
  'EMPLOYMENT_EXPENSE_GROUPS.Vehicle': '0.1 3.1 4.1',
  'EMPLOYMENT_EXPENSE_GROUPS.Parking': '0.1 2.1',
  'EMPLOYMENT_EXPENSE_GROUPS.Office supplies': '0.1 0.2',
  'EMPLOYMENT_EXPENSE_GROUPS.Other expenses': '0.1 2.1 3.1 3.2 4.1',
  'EMPLOYMENT_EXPENSE_GROUPS.Home office eligibility': '0.1',
  'EMPLOYMENT_EXPENSE_GROUPS.Home office amounts': '0.1 1.1 1.2 3.1 6.1 6.2',
  FOREIGN_TAX_QUESTION: '2.2 6.1',
  HOME_ACCESSIBILITY_CONDITIONS_QUESTION: '3.1 3.2 3.3 3.4 3.5',
  INVESTMENT_EXPENSES_QUESTION: '1.1',
  MOVING_QUESTION: '1.1 2.1 3.1 4.1 6.1 12.1 13.1 15.1 17.1 18.1 24.1 24.2',
  MULTIGENERATIONAL_CONDITIONS_QUESTION: '4.1 6.1 7.1 9.1 10.1 10.2 11.1 12.2',
  'NET_CAPITAL_LOSS_QUESTIONS.meetsConditions': '6.1',
  'NORTHERN_QUESTIONS.travelEligible': '1.1 4.1',
  'NORTHERN_QUESTIONS.benefitsEligible': '1.1 4.1 5.1',
  'PENSION_SPLIT_QUESTIONS.meetsConditions': '1.1 2.1 4.1 6.1',
  supportConditionsQuestion: '1.1 2.1 5.1',
  t3ConditionsQuestion: '1.1 1.2 3.1 6.1 7.1',
  AWARD_CONDITIONS: '3.1',
};
// The generated business variants reorder costs. Select follow-up assertions
// by wording rather than by position within a particular example.
const businessStatement =
  /^(I |My |If I |Nobody else |For shared rooms |For any |Each of my |All are in Canada|For condo fees|For purchases, the seller|Elsewhere I entered|The pay was reasonable|As far as I know|The total includes personal|For a pickup, van or SUV, I checked|This balance covers|It was (ready|reasonable)|For the full cost, I added|No one used a special)/;
// A group starts at its heading and ends at the next heading.
const sections = {
  'CHILD_DISABILITY_QUESTIONS.meetsConditions': { 2: 'caregiverAmount', 16: 'transfer', 27: null },
  'ADULT_CARE_QUESTIONS.meetsConditions': {
    5: 'care',
    12: 'federalCaregiver',
    18: 'saskatchewanAmount',
    21: 'infirmDependant',
    23: 'caregiver',
    29: 'transfer',
  },
  'OTHER_DEPENDANT_QUESTIONS.otherDependantsConditions': { 1: 'tuitionTransferred', 7: 'medicalExpenses' },
};
// Ask the engine for the wording added by each T776 field.
export function rentalTriggers(rental) {
  const lines = (expenses = {}, more = {}) => rental.rentalConditionsQuestion({ expenses, ...more }).split('\n');
  const common = lines();
  const result = new Map();
  for (const key of ['personalPortion', 'otherIncome']) {
    for (const line of lines({}, { [key]: 1 })) if (!common.includes(line)) result.set(line, key);
  }
  for (const key of rental.expenseKeys) {
    for (const line of lines({ [key]: 1 })) {
      if (!common.includes(line)) result.set(line, result.has(line) ? 'expenses' : 'expenses.' + key);
    }
  }
  return result;
}
export function confirmation(key, text, rental, agri, businessRules, classRules, buildingRules) {
  key = key
    .replace('OTHER_DEPENDANT_QUESTIONS.care.', 'ADULT_CARE_QUESTIONS.')
    .replace('CHILD_QUESTIONS.disability.', 'CHILD_DISABILITY_QUESTIONS.');
  const business =
    !!buildingRules ||
    key.startsWith('farmLinked.') ||
    key.startsWith('agriConditions.') ||
    /^(lateT4a|selfEmployment|businessVehicle|businessCca|farmCca|rental|rentalCca)ConditionsQuestion/.test(key);
  const group = key.startsWith('EMPLOYMENT_EXPENSE_GROUPS.') || key.startsWith('farmingConditionsQuestion.');
  if (!business && !group && !(key in reviewed)) return;
  if (key === 'farmingConditionsQuestion.confirm' || key === 'EMPLOYMENT_EXPENSES_QUESTION')
    return { lead: text, parts: [] };
  const lines = text.includes('\n') || group ? text.split('\n') : split(text);
  const lead = group ? '' : lines[0].replace(/^- /, '');
  const parts = [];
  let section;
  lines.forEach((line, i) => {
    if (Object.hasOwn(sections[key] ?? {}, i)) section = sections[key][i];
    if (buildingRules) section = buildingRules.has(line) ? 'building:' + buildingRules.get(line) : undefined;
    if (classRules) section = classRules.has(line) ? 'class:' + classRules.get(line) : undefined;
    if (key === 'PENSION_SPLIT_QUESTIONS.meetsConditions')
      section = i === 6 ? 'foreignSplit' : i === 7 ? 'foreignReceived' : undefined;
    if (key.startsWith('rentalConditionsQuestion')) section = rental.get(line);
    if (key.startsWith('selfEmploymentConditionsQuestion.'))
      section = businessRules.has(line) ? [...businessRules.get(line)] : undefined;
    if (key.startsWith('agriConditions.')) section = agri.has(line) ? [...agri.get(line)] : undefined;
    const push = (sentence, checked) => parts.push(section ? [sentence, checked, section] : [sentence, checked]);
    if (!group && !i) return;
    const clean = line.trim().replace(/^- /, '');
    const statement = group || (business ? !businessHelp.test(clean) : matches(reviewed[key], i));
    if (key.startsWith('farmingConditionsQuestion.') || /^\s+/.test(line)) {
      push(clean, key.startsWith('farmLinked.') ? false : statement);
      return;
    }
    // A note after a statement stays next to it, outside its label.
    const clauses = split(clean);
    if (key === 'FOREIGN_PENSION_QUESTIONS.meetsConditions') {
      const end = clauses.findIndex((text) => text.endsWith('U.S.'));
      if (end >= 0 && end + 1 < clauses.length) clauses.splice(end, 2, clauses.slice(end, end + 2).join(' '));
    }
    clauses.forEach((sentence, j) => {
      const more = business
        ? businessStatement.test(sentence) && !/^I can confirm this if|I can leave out this claim/.test(sentence)
        : !!additional[key]?.split(' ').includes(i + '.' + j);
      // Extra assertions in the same engine bullet need a tick of their own.
      const property =
        /^(saleConditions|rentalSaleConditions|living\.|death\.|rentalCcaConditionsQuestion|rentalConditionsQuestion)/.test(
          key,
        );
      const assertion =
        /^(In sales before GST|These items were only|These entries include no|Each one was ready|The allowance was about|In that case it is the total cost)/.test(
          sentence,
        ) ||
        (property &&
          /^(I |For each shared cost|You owned|You were|You did not|You are reporting|Neither you|For a sale to other|It was never|It became yours|Your partner was|The person who handled|They did not opt|During their ownership|Any income use|No special|There was no change|Its cost and starting|If equipment rented separately)/.test(
            sentence,
          ) &&
          !/^I can /.test(sentence));
      if (key.startsWith('farmLinked.')) {
        push(
          sentence,
          !/^(For a gift|For an inheritance|If the land was transferred without tax,|Check Guide|Affiliated people)/.test(
            sentence,
          ),
        );
        return;
      }
      if (buildingRules) {
        const timing = /^building:timing/.test(section);
        const tag = section;
        if (timing && j > 0) section += '.' + j;
        push(
          sentence,
          !/^(Class [136]\.|For equipment sales only|Count changes of use|Check Guide|Affiliated people)/.test(
            sentence,
          ) &&
            (timing ||
              /^building:limited/.test(section) ||
              j === 0 ||
              more ||
              assertion ||
              /^(Each building|None included|Its cost and starting|There was no|No special)/.test(sentence)),
        );
        section = tag;
        return;
      }
      push(sentence, key === 't5013ConditionsQuestion' || (j === 0 ? !!statement : more || assertion));
    });
  });
  return { lead, parts };
}
