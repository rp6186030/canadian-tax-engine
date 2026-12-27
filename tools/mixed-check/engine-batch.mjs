// Transport for the public return entry point. Tax expectations come from Python.
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { isDeepStrictEqual } from 'node:util';
import { calculateReturn, previewSocialAssistance } from '../../engine/return.ts';
import { parseRateFile } from '../../engine/rate-file.ts';
import { NO_ENTRIES } from '../../engine/input/sections/index.ts';
import { QUESTIONS } from '../../engine/input/scope.ts';

async function compareReturns() {
  const rates = Object.fromEntries(['federal', 'saskatchewan'].map(name => [
    name, parseRateFile(JSON.parse(readFileSync(`data/2025/${name}.json`, 'utf8'))),
  ]));
  const defaultQuestions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
  const blankT4 = {
    box16: null, box16A: null, box18: null, box20: null, box22: null, box24: null,
    box26: null, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false,
    box28: { cppQpp: false, ei: false, ppip: false },
  };

  function entries({ t4Slips = [], questions = {}, ...input }) {
    return {
      ...NO_ENTRIES, taxYear: 2025, maritalStatus: 'single', hasDependants: false,
      residentOfSaskatchewanAllYear: true, questions: { ...defaultQuestions, ...questions },
      t4Slips: t4Slips.map(slip => ({ ...blankT4, ...slip })), ...input,
    };
  }

  function run(input, keepTaxLines) {
    const answer = calculateReturn(entries(input), rates);
    if (answer.status === 'estimate') {
      const rows = Object.create(null);
      const counts = new Set();
      for (const { ref, value } of answer.result.lines) {
        const key = `${ref.form}|${ref.part ?? ''}|${ref.line}`;
        if (value.kind === 'count') counts.add(key);
        rows[key] = value.kind === 'money' ? value.amount : value.count;
      }
      return { status: answer.status, disabilityIncomeReminder: answer.checklist.some(item => item.code === 'DISABILITY_SUPPORTS_INCOME'),
        northernLaterReminder: answer.checklist.some(item => item.code === 'NORTHERN_LATER'),
        step4LossReminder: answer.checklist.some(item => item.code === 'EMPLOYMENT_DEDUCTION_LOSS'),
        agriAccruedFeesReminder: answer.checklist.some(item => item.code === 'FARM_ACCRUED_FEES'),
        earlierT4aFeesReminder: answer.checklist.some(item => item.code === 'T4A_REPORTED_EARLIER'),
        childCareStudyReminder: answer.checklist.some(item => item.code === 'CHILD_CARE_STUDY'),
        t3CostBaseReminder: answer.checklist.some(item => item.code === 'T3_COST_BASE'),
        childDisabilityCareReminder: answer.checklist.some(
        item => item.code === 'CHILD_DISABILITY_CARE',
      ), counts, rows, taxLines: keepTaxLines ? answer.result.lines : undefined, benefits: answer.benefits ?? null };
    }
    return {
      status: answer.status,
      benefits: answer.benefits ?? null,
      reasons: (answer.reasons ?? answer.problems).map(({ code, field, message, cra }) => ({
        code, field, message, cra,
      })),
    };
  }

  function safeRun(input, keepTaxLines = false) {
    try {
      return run(input, keepTaxLines);
    } catch (error) {
      return { status: 'threw', reasons: [{ code: error.name, message: error.message }] };
    }
  }

  function countryWorksheets(rows) {
    const countries = new Map();
    for (const [key, value] of Object.entries(rows)) {
      if (!key.startsWith('T2209|Country ') && !key.startsWith('T2036|Country ')) continue;
      const [form, part, line] = key.split('|');
      if (!countries.has(part)) countries.set(part, []);
      countries.get(part).push([form, line, value]);
    }
    return [...countries.values()].map(sheet => JSON.stringify(sheet.sort())).sort();
  }

  function changes(base, variant, name) {
    if (base.status !== 'estimate' || variant.status !== 'estimate') {
      const signatures = result => (result.reasons ?? []).map(
        reason => reason.code ?? reason.message,
      ).sort().join('|');
      return base.status === variant.status && signatures(base) === signatures(variant)
        ? [] : [[base.status, variant.status, base.reasons, variant.reasons]];
    }
    const renumbered = name === 'slip order' &&
      JSON.stringify(countryWorksheets(base.rows)) === JSON.stringify(countryWorksheets(variant.rows));
    const rows = [...new Set([...Object.keys(base.rows), ...Object.keys(variant.rows)])]
      .filter(key => !renumbered || !/^(T2209|T2036)\|Country \d+\|/.test(key))
      .filter(key => base.rows[key] !== variant.rows[key])
      .map(key => [key, base.rows[key] ?? null, variant.rows[key] ?? null]);
    if (base.t3CostBaseReminder !== variant.t3CostBaseReminder) {
      rows.push(['T3_COST_BASE', base.t3CostBaseReminder, variant.t3CostBaseReminder]);
    }
    return rows;
  }

  const zeroEquivalent = new Set(['empty parts', 'all-zero parts', 'zero 30% T4E', 'zero disposition']);
  const isBlankOrZero = value => value === null || value === 0;
  const requiredAmounts = new Set([
    'T1||12500', 'T1||12599', 'T1||12600', 'T1||12900', 'T1||12905', 'T1||12906', 'T1||20805', 'T1||21500',
    'T1||13000', 'T1||43700', 'T1||48400', 'T1||48500',
    'T1||11300', 'T1||11400', 'T1||11410', 'T1||14600', 'T1||23200', 'T1||23500', 'T1||25000',
    'T1||30100', 'T1||42200', 'SK428||58080', 'SK428||58220',
    'T1||11500', 'T1||13499', 'T1||13500', 'T1||13699', 'T1||13700', 'T1||13899', 'T1||13900',
    'T1||12100', '5000-D1|Line 12100 worksheet|6', 'T1||25200', 'T1||25300', 'T1||25700', 'T1||26000',
    'T1||12799', 'T1||12800', 'T1||21999', 'T1||22000',
    'T1||10100', 'T1||10105', 'T1||10120', 'T1||10130', 'T1||10400', 'T1||22900', 'T1||23100',
    'T1||40427', 'T1||40500', 'T1||41700', 'SK428||68', 'SK428||70', 'SK428||61540', 'Schedule 3||17600',
    '5000-D1|Lines 12000 and 12010 worksheet|1', '5000-D1|Lines 12000 and 12010 worksheet|6',
    '5000-D1|Line 12100 worksheet|1', '5000-D1|Line 40425 worksheet|1',
    'T1||11600', 'T1||21000', 'T1||21400', 'T1||30400', 'T1||30425', 'T1||30450', 'T1||30499',
    'T1||30500', 'T1||31800', 'Schedule 5|Line 30300|51090', 'Schedule 5|Line 30400|51100',
    'T1||14099', 'T1||14100', 'T1||24400', 'T1||24900', 'T1||25500', 'T1||32400', 'T1||33199', 'T1||33200', 'T1||45200',
    'SK428||58160', 'SK428||58200', 'SK428||58209', 'SK428||58210', 'SK428||58400', 'SK428||58480',
    'SK428||58729', 'SK428||58769',
    'T1||22200', 'T1||31000', 'T1||31400', 'T1||42100', 'T1||45700',
    'SK428||58280', 'SK428||58360',
    'T1||30300', 'T1||32600', 'T1||41500', 'T1||45200', 'T1||45300', 'SK428||58120', 'SK428||58640',
  ]);
  const worksheetPrefixes = ['T776|', 'T2125|', 'T2042|', 'T1163|', 'T1175|', 'Schedule 15|', 'S7|Part E|', 'GST370|', 'S8|Part 4|', 'S8|Part 5|',
    'Schedule 5|Line 30300|', '5000-D1|Line 45200 worksheet, column 2|',
    'Schedule 2|', 'Schedule SK(S2)|', 'Schedule 6|Column 2|', 'T1032|', 'T778|', 'Schedule 5|Line 30400|',
    '5000-D1|Child ', '5008-D|Child ', '5000-D1|Line 33199 worksheet',
    'Schedule 5|Line 30425|', 'Schedule 5|Line 30450', '5008-D|Line 58200 worksheet', '5008-D|Line 58400 worksheet',
    '5000-D1|Dependant ', '5008-D|Dependant ', 'T2209|', 'T2036|'];
  const rdspRows = key => /^5000-D1\|Line (?:23500 worksheet\|(?:9|13)|25000 worksheet\|(?:3|7)|45200 worksheet(?:, column 2)?\|(?:2|4))$/.test(key)
    || /^Schedule 6\|(?:Column 2)?\|(?:9|11)$/.test(key);
  const newWorksheet = key => worksheetPrefixes.some(prefix => key.startsWith(prefix));
  const requiredRows = key => key.startsWith('Schedule 6|Column 2|') || key.startsWith('T691|') ||
    key === 'T1||12200' || key.startsWith('T776|Partnership ') ||
    key === 'T1||25600' || key === 'T1||25400' || key.startsWith('T657|') || key.startsWith('T936|') ||
    /^(?:T2042|T1175)\|Area F\|9924$/.test(key) || key.startsWith('T929|') || key.startsWith('T2222|') || key.startsWith('T1212|') || key.startsWith('T2205|') ||
    key.startsWith('T1436|Line 21700|') || key === 'T1||21699' || key === 'T1||21700' || key.startsWith('T1223|') ||
    key === 'Schedule 3||17800' ||
    /^Schedule 3\|[^|]*\|(?:10999|11000|13599|13800|15800|17900|17905|17906)$/.test(key) || key.startsWith('T2091(IND)|') ||
    key === 'T1A|Part 4|P' ||
    /^T776\|(?:Calculation A, |Area [DE](?:\||, )|Area F\|9924$)/.test(key) ||
    /^T776\|[^|]*\|994[78]$/.test(key) ||
    /^T1163\|\|(?:9950|Total [BDE]|9959|996[089]|[ABC]|994[46])$/.test(key) ||
    /^T1175\|\|(?:9|10|Total)$/.test(key) ||
    /^T778\|\|(?:1[5-79]|2[0-5]|67990)$/.test(key) ||
    /^T2042\|\|(?:9659|4[ABC]|989[89]|5[ABC]|9946)$/.test(key);
  // A printed optional source row may be blank when its carried amount
  // is zero. Subtotals and nonzero source amounts still compare exactly.
  const optionalMinTaxZero = key => /^T691\|Part 1\|(?:15|19|20|21|22|23|28|29|30|32|51|52|55|56|57|58|64|67|69|70|71|A|B|C|84|85|87)$/.test(key)
    || /^T691\|Part 2\|(?:3|6)$/.test(key);
  const otherT4Rows = key => /^(?:T1\|\|101(?:05|20|30)|Schedule 6\|\|(?:38105|4|8)|T777\|\|(?:1|2|4|44|45))$/.test(key);

  const benefitReasons = reasons => reasons.map(reason => reason.code);

  function benefitValue(benefit) {
    if (!benefit) return null;
    const { status, annual, payments, timingNote, reasons, ccb, cgeb } = benefit;
    if (status === 'not requested') return { status };
    if (status === 'unsupported') {
      return { status, reasons: benefitReasons(reasons),
        ...(ccb ? { ccb: benefitValue(ccb) } : {}), ...(cgeb ? { cgeb: benefitValue(cgeb) } : {}) };
    }
    return ccb ? { status, ccb: benefitValue(ccb), cgeb: benefitValue(cgeb) }
      : { status, annual, payments, timing: Boolean(timingNote) };
  }

  function checkBenefits(expected, actual) {
    const differences = [];
    const value = benefitValue(actual);
    const { rows: expectedRows = {}, ...summary } = expected ?? {};
    if (!isDeepStrictEqual(expected ? summary : null, value)) {
      differences.push(['benefits summary', expected ? summary : null, value]);
    }
    const actualRows = Object.create(null);
    for (const { ref, value } of actual?.result?.lines ?? []) {
      const key = `${ref.form}|${ref.part ?? ''}|${ref.line}`;
      if (Object.hasOwn(actualRows, key)) differences.push([key, 'one row', 'duplicate']);
      actualRows[key] = value.kind === 'money' ? value.amount : value.kind;
    }
    const keys = new Set([...Object.keys(expectedRows), ...Object.keys(actualRows)]);
    for (const key of keys) {
      if (expectedRows[key] !== actualRows[key]) differences.push([key, expectedRows[key] ?? null, actualRows[key] ?? null]);
    }
    return { differences, rowComparisons: keys.size };
  }

  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    const { input, expected, counts, variants, joint, expectedBenefits, rentalSaleCheck, cppMonthsOmitted,
      checkAssistance } = JSON.parse(line);
    const hasBenefitRequest = input.benefits != null;
    const hasEarlierFeeComparison = Object.keys(variants).some(name => name.startsWith('earlier T4A:'));
    const jointShareComparison = 'joint investments as sole-owner shares';
    const expectedCounts = new Set(counts);
    const result = safeRun(input, hasBenefitRequest || hasEarlierFeeComparison || Object.hasOwn(variants, jointShareComparison));
    const benefitCheck = checkBenefits(expectedBenefits, result.benefits);
    let shared = 0;
    let minimumTaxRows = 0;
    const differences = [];
    const onlyEngine = [];
    const onlyOracle = [];
    if (result.status === 'estimate' && expected !== null) {
      if (cppMonthsOmitted) {
        for (const key of Object.keys(result.rows)) {
          if (key.startsWith('S8|Part 2|')) differences.push([key, null, result.rows[key]]);
        }
      }
      const hasPart4 = Object.hasOwn(expected, 'S8|Part 4|14');
      const requiresCppRoute = (input.selfEmployment != null || input.farming != null) && hasPart4;
      const missingCppMonths = requiresCppRoute && !Object.hasOwn(expected, 'S8|Part 2|A');
      const deferralWithoutSlip = expected['T1212||65210'] > 0 && !input.t4Slips?.length;
      const t5013 = input.t5013Slips ?? [];
      const slipField = (...fields) => t5013.some(slip => fields.some(field => slip[field] != null));
      const partnershipRow = key => t5013.length && (
        (key === 'T1||12599' && slipField('box117')) ||
        (key === 'T1||12600' && slipField('box107', 'box110', 'box117')) ||
        (key === 'T1||13499' && slipField('box118')) ||
        (key === 'T1||43700' && slipField('box168')) ||
        (key === 'Schedule 3||17400' && slipField('box151')) ||
        /^5000-D1\|(?:Line 12100 worksheet\|3|Lines 12000 and 12010 worksheet\|[49]|Line 40425 worksheet\|4)$/.test(key));
      const foreignPension = input.foreignPensions?.some(entry => Number(entry.amount) > 0);
      const foreignPensionRow = key => foreignPension && (
        key.startsWith('5000-D1|Line 31400 worksheet|') ||
        (key === 'T1||25700' && Object.hasOwn(expected, 'T1||25600')));
      const shareRow = key => /^T776\|(?:Rental \d+)?\|(?:2|9945)$/.test(key);
      const machineryParts = new Set((input.farmCca?.classes ?? []).map(({ class: number }) => `Area A, Class ${number}`));
      const buildingClasses = new Set((input.farmCca?.classes ?? []).filter(row =>
        row.dispositions?.some(sale => sale.landSale != null)).map(row => row.class));
      const soldBusinessClasses = new Set((input.businessCca?.classes ?? []).filter(item => item.dispositions?.length)
        .map(({ class: number }) => `Area A, Class ${number}`));
      const businessSaleRow = key => {
        const [form, part, line] = key.split('|');
        return form === 'T2125' && soldBusinessClasses.size > 0 && (
          part === 'Area D' || part.startsWith('Area D, Class ') ||
          (soldBusinessClasses.has(part) && ['2', '5', '7', '21', '22'].includes(line)) ||
          key === 'T2125|Area A|ii' || key === 'T2125||9936');
      };
      const farmForm = input.farming?.agriPrograms ? 'T1163' : 'T2042';
      const machineryForm = input.farming?.agriPrograms ? 'T1175' : 'T2042';
      const buildingRow = key => {
        if (!buildingClasses.size) return false;
        const [form, part, line] = key.split('|');
        return form === machineryForm && (
          (part.startsWith('Calculation A, Class ') || part.startsWith('Area E, Class ')) ||
          ['Area E|9928', 'Area F|9924', 'Area C|9927'].includes(`${part}|${line}`) ||
          (part.startsWith('Area A, Class ') && buildingClasses.has(part.slice('Area A, Class '.length))));
      };
      const requiredMachineryRow = key => machineryParts.size > 0 &&
        (key === `${farmForm}||9936` || key === `${machineryForm}|Area A|ii` ||
          (key.startsWith(`${machineryForm}|`) && /\|(?:7|21|22)$/.test(key) && machineryParts.has(key.split('|')[1])));
      for (const [key, amount] of Object.entries(result.rows)) {
        if (Object.hasOwn(expected, key)) {
          shared++;
          if (key.startsWith('T691|')) minimumTaxRows++;
          if (amount !== expected[key]) differences.push([key, expected[key], amount]);
          else if (amount === 0 && (key === 'T1||24400' || key === 'T1||24900')) differences.push([key, null, amount]);
          const expectedCount = expectedCounts.has(key);
          const resultCount = result.counts.has(key);
          if (expectedCount !== resultCount) {
            differences.push([key, expectedCount ? 'count' : 'money', resultCount ? 'count' : 'money']);
          }
        } else {
          onlyEngine.push([key, amount]);
          if (amount === 0 && optionalMinTaxZero(key)) continue;
          if (requiredRows(key) || shareRow(key) || businessSaleRow(key) || buildingRow(key) || foreignPensionRow(key) || partnershipRow(key) ||
              (amount !== 0 && (newWorksheet(key) || otherT4Rows(key) || rdspRows(key))) ||
              (deferralWithoutSlip && (key.startsWith('T2204|') || (!requiresCppRoute && key.startsWith('S8|')))) ||
              (requiresCppRoute && /^S8\|Part (3[ab]?|5)\|/.test(key))) {
            differences.push([key, null, amount]);
          } else if (missingCppMonths && /^S8\|(Part 2|Part 4)\|/.test(key)) {
            differences.push([key, null, amount]);
          }
        }
      }
      for (const [key, amount] of Object.entries(expected)) {
        if (Object.hasOwn(result.rows, key)) continue;
        if (amount === 0 && optionalMinTaxZero(key)) continue;
        if (amount !== 0) onlyOracle.push([key, amount]);
        // T2036 page 1 permits omitting a sheet when all eligible tax was used federally.
        if (key.startsWith('T2036|')) {
          const row3 = `T2036|${key.split('|', 2)[1]}|3`;
          if (expected[row3] === 0 && !Object.hasOwn(result.rows, row3)) continue;
        }
        if (key === 'T1||167' || requiredRows(key) || requiredMachineryRow(key) || shareRow(key) || businessSaleRow(key) || buildingRow(key) || foreignPensionRow(key) || partnershipRow(key) ||
            (expected['S8|Part 5|1'] < 0 && (key === 'S8|Part 5|30' || key === 'S8|Part 5|42')) ||
            (requiresCppRoute && key === 'S8|Part 4|14') ||
            (amount !== 0 && (newWorksheet(key) || otherT4Rows(key) || rdspRows(key) || requiredAmounts.has(key)))) {
          differences.push([key, amount, null]);
        }
      }
      for (const key of ['T1||48400', 'T1||48500']) {
        if (!Object.hasOwn(expected, key) && (result.rows[key] ?? 0) !== 0) {
          differences.push([key, 0, result.rows[key]]);
        }
      }
      if (expected['T1||33199'] > 0 && !Object.hasOwn(expected, 'T1||33099')) {
        for (const key of ['T1||33099', 'SK428||58689']) {
          if (Object.hasOwn(result.rows, key)) differences.push([key, null, result.rows[key]]);
        }
      }
      if (input.netCapitalLosses && !Object.hasOwn(expected, 'T1||25300') && Object.hasOwn(result.rows, 'T1||25300')) {
        differences.push(['T1||25300', null, result.rows['T1||25300']]);
      }
    }
    const checks = {};
    const zeroRows = {};
    if (rentalSaleCheck && result.status === 'estimate') {
      const capped = ['T776', 'T2125', 'T2042', 'T1175'].reduce((total, form) =>
        total + (result.rows[`${form}|Area D|9926`] ?? 0) + (result.rows[`${form}|Area E|9928`] ?? 0), 0);
      const qualified = rentalSaleCheck.farmBuildings ? (result.rows['Schedule 3||11000'] ?? 0) : 0;
      const gain = qualified + (result.rows['Schedule 3||13800'] ?? 0) - rentalSaleCheck.otherLandGain;
      const net = rentalSaleCheck.netProceedsMinusLandBasis;
      checks['rental and equipment proceeds split once'] = capped + gain === net ? [] : [
        ['net sale proceeds less land basis', net, capped + gain],
      ];
    }
    if (hasBenefitRequest) {
      const { benefits, ...withoutBenefits } = input;
      const without = safeRun(withoutBenefits, true);
      checks['benefits leave tax unchanged'] = changes(result, without, 'benefits');
      if (result.status === 'estimate' && !isDeepStrictEqual(result.taxLines, without.taxLines)) {
        checks['benefits leave tax unchanged'].push(['complete tax lines changed']);
      }
    }
    for (const [name, variant] of Object.entries(variants)) {
      const earlierFeeComparison = name.startsWith('earlier T4A:');
      const compareFullReturn = earlierFeeComparison || name === jointShareComparison;
      const other = safeRun(variant, compareFullReturn);
      const differences = changes(result, other, name);
      if (compareFullReturn && result.status === 'estimate' && other.status === 'estimate') {
        if (!isDeepStrictEqual(result.taxLines, other.taxLines)) differences.push(['complete tax lines changed']);
        if (!isDeepStrictEqual(result.benefits, other.benefits)) differences.push(['benefit estimates changed']);
        if (earlierFeeComparison && other.earlierT4aFeesReminder) differences.push(['earlier fees reminder without an earlier amount']);
      }
      checks[name] = [];
      for (const change of differences) {
        if (zeroEquivalent.has(name) && change.length === 3 &&
            isBlankOrZero(change[1]) && isBlankOrZero(change[2])) {
          zeroRows[name] ??= [];
          zeroRows[name].push(change[0]);
        } else {
          checks[name].push(change);
        }
      }
    }
    const jointRows = joint && result.status === 'estimate' ? result.rows : undefined;
    let assistance;
    if (checkAssistance) {
      const { partnerComparison, ...comparisonEntry } = input.socialAssistance;
      assistance = {
        first: previewSocialAssistance(entries({ ...input, socialAssistance: comparisonEntry }), rates),
        second: previewSocialAssistance(entries(input), rates),
        lines: result.status === 'estimate' ? Object.fromEntries(
          ['11600', '13500', '14500', '21000', '21400', '21500', '23500', '23600', '25000',
            '30300', '167'].map(
            row => [row, result.rows[`T1||${row}`] ?? 0],
          ),
        ) : undefined,
      };
    }
    process.stdout.write(`${JSON.stringify({
      status: result.status, reasons: result.reasons, shared, minimumTaxRows, differences, onlyEngine, onlyOracle, checks, zeroRows, jointRows,
      benefitCheck, assistance,
      childDisabilityCareReminder: result.childDisabilityCareReminder ?? false,
      disabilityIncomeReminder: result.disabilityIncomeReminder ?? false,
      t3CostBaseReminder: result.t3CostBaseReminder ?? false,
      northernLaterReminder: result.northernLaterReminder ?? false,
      step4LossReminder: result.step4LossReminder ?? false,
      agriAccruedFeesReminder: result.agriAccruedFeesReminder ?? false,
      earlierT4aFeesReminder: result.earlierT4aFeesReminder ?? false,
      childCareStudyReminder: result.childCareStudyReminder ?? false,
    })}\n`);
  }
}

await compareReturns();
