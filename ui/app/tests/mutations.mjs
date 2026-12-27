// Run with node ui/app/tests/mutations.mjs. Vite changes one source string
// in memory per process. A broken import or a crashed runner is not a catch.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mistakes = [
  ['engine/input/sections/t4', 'const SLIP_KEYS = [', "const SLIP_KEYS = ['box99',"],
  ['disability', "condition+'.'", "condition"],
  ['disability', "supports.meetsConditions.split('\\n- ')", "supports.meetsConditions.split('\\n- ').slice(0,-1)"],
  ['disability', "pay && pay!=='0.00'", "false"],
  ['employee', "v['tuition.disabilityOrImpairment']==='false'", "false"],
  ['entries', "path==='rdspRepayment.hasIncome' && answer==='true'", "false"],
  ['dependencies', "'rdspRepayment.repaid','rdspRepayment.amount']", "'rdspRepayment.repaid']"],
  ['dependencies', "'disabilitySupports.schoolWeeks',...work", "...work"],
  ['dependencies', "'medicalExpenses.selected','medicalExpenses.expenses','medicalExpenses.attendantOrFacilityCare',", "'medicalExpenses.selected','medicalExpenses.attendantOrFacilityCare',"],
  ['scope-dependencies', "'rdspRepayment.selected','rdspRepayment.hasIncome','rdspRepayment.repaid','rdspRepayment.amount',", "'rdspRepayment.selected',"],

  ['entries', "['O','A','Blank on my slip']", "['O','A','Blank on my slip','Other or unsure']"],
  ['dependencies', "delete points![text];", "continue;"],
  ['dependencies', "['t5007Slips.#.box11','t5007Slips.#.box13'", "['t5007Slips.#.box13'"],
  ['dependencies', "if (parsed(original ?? '') === parsed(text))", "if (false)"],
  ['entries', 'if (value === undefined) return fail(path);', 'if (value === undefined) return false;'],
  ['entries', "field === 'money' || control?.nullable)) return null", "field === 'money' || control?.nullable)) return '0.00'"],
  ['entries', "return dollars(value) ??", "return (value === '0.00' ? null : dollars(value)) ??"],
  ['entries', "return value === 'true';", "return value === 'false';"],
  ['entries', "if (draft.values.pickedAll !== 'true')", 'if (false)'],
  ['entries', 'for (const page of unfinished(draft, form))', 'for (const page of [])'],
  ['entries', 'if (draft.selected.includes(id))', 'if (false)'],
  ['entries', 'const count = draft.counts[path];', 'const count = at.children.size;'],
  ['entries', 'points[s] === true', 'true'],
  ['entries', 'Object.hasOwn(points, s)', 'true'],
  ['dollars', "padEnd(2, '0')", "padStart(2, '0')"],
  ['dollars', 'text.trim().replace', "text.trim().replace(/(\\.\\d\\d)\\d+$/, '$1').replace"],
  ['dollars', 'if (whole.length > 14)', 'if (whole.length >= 14)'],
  ['dollars', 'return amount;', 'return amount.replace(/^-/, "");'],
  ['entries', '.filter(path => !active.has(path))', '.filter(() => false)'],
  ['answers', 'for (const id of shown)', 'for (const id of ids)'],
  ['entries', 'c.prompt, c.statements', 'c.prompt, []'],
  ['answers', 'value.version !== 1', 'false'],
  ['forms', 'applicable(draft, key)', 'true'],
  ['forms', "require('pensionFromSpouseDeath')", 'void 0'],
  ['entries', "(!count && !path.includes('.'))", 'false'],
  ['entries', '...Object.keys(draft.ticks)', ''],
  ['storage', 'savedRevision === revision && ', ''],
  ['storage', 'if (!explicit && queuedRevision !== current)', 'if (false)'],
  ['storage', "const explicit = reason === 'clear';", "const explicit = true;"],
  ['storage', 'previous = latest = null;', 'previous = null;'],
  ['storage', '!valid(draft) || previous === undefined', 'previous === undefined'],
  ['answers', 'if (validDraft(value)) return value;', 'return value;'],
  ['estimate', "field.replace(/\\[(\\d+)\\]/g, '.$1')", 'field'],
  ['estimate', "result = undefined;\n      delete draft.finished", "delete draft.finished"],
  ['estimate', 'Your entries are kept.', ''],
  ['questions', "acquisition !== 'ordinary'", 'true'],
  ['questions', 't3ConditionsQuestion(s.t3Slips)', 't3ConditionsQuestion([])'],
  ['questions', 'rentalSaleConditions(row)', 'rentalSaleConditions(true)'],
  ['questions', 'tagged && !isBuilding(sale)', 'false'],
  ['employee', 'rows.splice(remove, 1)', 'rows.pop()'],
  ['employee', "moved[id + '.' + (Number(index)-1)", "moved[id + '.' + (Number(index))"],
  ['employee', 'saved !== signature(step)', 'false'],
  ['employee', "if (!s.deduction) add", "if (false) add"],
  ['employee', "old.slips.map(() => '')", 'old.slips.slice()'],
  ['dependencies', "'t4Slips.*.box14']", "'t4Slips.*.box16']"],
  ['dependencies', "'t4Slips.*.box46'", "'t4Slips.*.box44'"],
  ['dependencies', "'benefits.under19Exception':[...eligibility,", "'benefits.under19Exception':["],
  ['entries', 'parseDollars(portion) > parseDollars(full)', 'false'],
  ['estimate', "path === 'tuition.livedInSaskatchewanAtEndOf2024'", 'false'],
  ['dependencies', "'medicalExpenses.attendantOrFacilityCare':['medicalExpenses.expenses',", "'medicalExpenses.attendantOrFacilityCare':["],
  ['scope-dependencies', "interestFromPrivateDebtor:['birthYear',", 'interestFromPrivateDebtor:['],
  ['scope-dependencies', "partnerTransferChildren:[...transfer,...children,", 'partnerTransferChildren:[...transfer,'],
  ['scope-dependencies', "const interest = [...t5(...INTEREST_BOXES)", "const interest = [...t5('13','14','15')"],
  ['scope-dependencies', "interestFromPrivateDebtor:['birthYear',...t5(...INTEREST_BOXES)", "interestFromPrivateDebtor:['birthYear',...t5('13','14','15')"],
  ['scope-dependencies', "tuitionEligibilityUncertain:['birthYear',", "tuitionEligibilityUncertain:["],
  ['dependencies', "if (!validYear(d.values.birthYear))", 'if (false)'],
  ['scope-dependencies', "'exemptAmount','longTerm','sourceExempt','eligibleTax','taxConditions'", "'exemptAmount','longTerm','sourceExempt','taxConditions'"],
  ['scope-dependencies', "rdspIncome:[...t4a('131'),...rsp('28'),", "rdspIncome:[...t4a('131'),"],
  ['scope-dependencies', "...rsp('22','24','26','36','spousal')", "...rsp('22','24','36','spousal')"],
  ['scope-dependencies', "cppPensionStarted:[...work,", 'cppPensionStarted:['],
  ['dependencies', 'foreignIncomeConditions:[...foreign,...expenses]', 'foreignIncomeConditions:nothing'],
  ['scope', "slip('t3Slips', 'box21',", "slip('t3Slips', 'box18',"],
  ['scope', "year > 2025 - ADULT_AGE", "year >= 2025 - ADULT_AGE"],
  ['entries', "if (path.endsWith('.treatyExempt')) all.push", "if (false) all.push"],
  ['entries', "const stops = id !== 't4Slips' &&", 'const stops = false &&'],
  ['questions', 't5013ConditionsQuestion(s.t5013Slips)', 't5013ConditionsQuestion([])'],
  ['scope', 'if (!keep.has(id)) delete draft.values', 'if (false) delete draft.values'],
  ['entries', "if (code === 'C') fail(path, 'Box 16", "if (false) fail(path, 'Box 16"],
  ['claims', 'if (v[key] === claimSignature(d,id))', 'if (true)'],
  ['claims', 'c.optional && !v[c.path]', '!v[c.path]'],
  ['claims', "String(outside === 'false')", "String(outside === 'true')"],
  ['claims', "v['tuition.' + key] = '0'", "void 0"],
  ['entries', '> BigInt(parseDollars(total))', '< 0n'],
  ['entries', "path === 'medicalExpenses.forOthers' && answer==='true' && !draft.selected.includes('otherDependants')", 'false'],
  ['family', 'if (required.under19Exception)', 'if (false)'],
  ['claims', "v['benefits.ccb'] = 'skip'", "v['benefits.ccb'] = 'yes'"],
  ['family', "if (v['benefits.skip'] === 'true')", "if (false)"],
  ['family', "who === 'me' ? 'childAmount'", "who === 'me' ? 'none'"],
  ['claims', "v['partner.meetsConditions'] = 'false'", "v['partner.meetsConditions'] = 'true'"],
  ['entries', "draft.values[path + '.' + i + '.include'] === 'false'", 'false'],
  ['dependants', "if (v[at+'disabilityClaim']!=='true') return fields;", "return fields;"],
  ['family', "conditions.splice(pair ? 2 : 1,2)", "conditions.splice(1,2)"],
  ['family', "rows[Number(n)] ?? match", 'match'],
  ['family', "key === 'seniorSupplementary' ? 'ageAmount' : key", 'key'],
  ['employee', "d.displayNames['child'+i] ?? ''", "''"],
  ['employee', "move[list+'.'+(Number(index)-1)", "move[list+'.'+Number(index)"],
  ['scope-dependencies', "saskatchewanCredits:['children','dependentChildren.selected','dependentChildren.count']", "saskatchewanCredits:[]"],
  ['scope-dependencies', "childAmountExceptions:['comparison.26000',", "childAmountExceptions:["],
  ['scope-dependencies', "'partnerTransfers.federal.childCaregiver','partnerTransfers.use.childCaregiver'", "'partnerTransfers.federal.childCaregiver'"],
  ['family', "who === 'neither' || mark === 'false'", "who === 'neither'"],
  ['entries', "if (answer !== 'no') fail", "if (false) fail"],
  ['entries', 'Number(count)!==included(draft)', 'false'],
  ['entries', 'full && parseDollars(full) !== included(draft)', 'false && parseDollars(full) !== included(draft)'],
  ['employee', 'answerChanged(s.draft,path,evidence(s,id,facts[id]))', 'false'],
  ['dependencies', '!paid(\'eligibleTax\')', 'false'],
  ['dependencies', '(result.get(country) ?? 0)+1', '1'],
  ['comparisons', "'30425','45200','32600'", "'30425','32600'"],
  ['comparisons', "formatDollars(parseDollars(partner))", "formatDollars(mine)"],
  ['employee', "for (const path of paths) invalidateAnswers(s,path,true);", ""],
  ['employee', "keys.push(s.nextChild++)", "keys.push(Math.max(-1,...keys)+1)"],
  ['employee', "if (marked) {", "if (false) {"],
  ['employee', "s.draft.subjects[path]=evidence(s,id,facts[id])", "s.draft.subjects[path]=''"],
  ['scope-dependencies', "otherPersonSplitIncome:['comparison.claims']", "otherPersonSplitIncome:[]"],
  ['employee', "s.otherKeys!.push(s.nextOther!++)", "s.otherKeys!.push(Math.max(-1,...s.otherKeys!)+1)"],
  ['employee', "k>=s.nextOther!", "k>s.nextOther!"],
  ['employee', "const box=rest.join('.')", "const box=rest[0]"],
  ['employee', "if (eligible) add(at+'eligibleClaim'", "if (false) add(at+'eligibleClaim'"],
  ['employee', "s.draft.subjects[path]!==amount", "false"],
  ['employee', "l.ref.line==='21400'", "l.ref.line==='26000'"],
  ['dependants', "if (eligible) fields.push", "if (false) fields.push"],
  ['dependants', "if (transfer) fields.push(...amounts(key+'transfer.',adult))", "if (false) fields.push(...amounts(key+'transfer.',adult))"],
  ['dependants', "if (v[at+'eligibleClaim']==='true') v[at+'care.federalCaregiver']='false'", "if (false) v[at+'care.federalCaregiver']='false'"],
  ['dependants', "box(at+'line109'", "box(at+'medicalExpenses'"],
  ['dependants', "if (!d.selected.includes('childCare')) {", "if (true) {"],
  ['dependencies', "if (removed && topic==='childCare' && before)", "if (false)"],
  ['dependencies', "owner!==topic && gone.some", "false && gone.some"],
  ['comparisons', "amount('5000-D1','13',person)", "amount('T1','31800')"],
  ['comparisons', "amount('5008-D','12',person)", "amount('SK428','58480')"],
  ['comparisons', "amount('Schedule 5','3','Line 30450, '+person)", "0"],
  ['comparisons', "amount('5008-D','5','Line '+line+' worksheet, '+person)", "0"],
  ['scope-dependencies', "'otherDependants.*.medicalExpenses','otherDependants.*.line109'", "'otherDependants.*.medicalExpenses'"],
  ['working-family', "derived:!claiming(d)", "derived:false"],
  ['working-family', "if (coupled(d) && advancesOnly(d))", "if (false)"],
  ['working-family', "pair && advancesOnly(d) &&", "false &&"],
  ['working-family', "statements:[receipts,...parts", "statements:[...parts"],
  ['employee', "todo.splice(index,0,...todo.splice(index+1,1))", "void 0"],
  ['working-family', "reader.problems.some(p=>p.field===path)", "false"],
  ['working-family', "direction !== 'both' && direction !== key", "direction !== key"],
  ['dependencies', "const careEarnings = ['t4aP.selected','t4aP.box16',", "const careEarnings = ['t4aP.selected',"],
  ['working-family', "supportChecks.map(check)", "[]"],
  ['working-family', "careChecks.map(check)", "[]"],
  ['working-family', "if (v['childCare.sameIncome']==='true')", "if (false)"],
  ['working-family', "groups.filter(g=>g===key)", "groups.filter(g=>true)"],
  ['working-family', "v['childCare.exceptions']==='false'", "false"],
  ['working-family', "at+'advancedBasic',label:", "at+'advancedDisability',label:"],
  ['working-family', "if (claiming(d))", "if (true)"],
  ['working-family', "value && dollars(value)!=='0.00'", "false"],
  ['entries', "if (answer === 'adult')", "if (false)"],
  ['comparisons', "value('23400')", "value('15000')"],
  ['employee', "s.draft.subjects[path]!==JSON.stringify(incomes)", "false"],
  ['scope-dependencies', "'canadaWorkersBenefit.advancedBasic','canadaWorkersBenefit.partner.advancedBasic'", "'canadaWorkersBenefit.advancedBasic'"],
  ['scope-dependencies', "'childCare.sameIncome','childCare.exceptions','childCare.otherPerson.*'", "'childCare.sameIncome','childCare.exceptions'"],
  ['scope', "partner+medicalExpenses partnerTransfers", "partner+medicalExpenses"],
];

const index = process.env.BRIGHTTAX_MISTAKE;
export default {
  plugins: [{
    name: 'adapter-mistake',
    enforce: 'pre',
    transform(code, id) {
      const [file, before, after] = mistakes[Number(index)] ?? [];
      if (!file || !id.endsWith((file.startsWith('engine/') ? '/' : '/ui/app/') + file + '.ts')) return;
      if (code.split(before).length !== 2) throw Error('Update mutation for ' + before);
      return code.replace(before, () => after);
    },
  }],
  // npm test compares all production examples. Repeat one mixed return
  // from each batch along with the focused regressions for each mistake.
  test: { isolate: false, maxWorkers: 1,
    testNamePattern: /^(?!.*(?:reaches identical parsed inputs|through the pension pages preserves))|app-(family|claims|slips|everyday)\/01-|app-family\/06-|child-care\/05-|partner-workers-benefit\/06-|support-payments\/06-/,
    include: [Number(index) === 0 ? 'ui/app/tests/raw.test.ts' : 'ui/app/tests/{answers,dependencies,edge,questions,review,scope,slips,pensions,storage}.test.ts'], cache: false, fsModuleCache: false },
};

async function run(i) {
  const args = ['node_modules/vitest/vitest.mjs', 'run', '--config', 'ui/app/tests/mutations.mjs', '--reporter=json'];
  const temp = await mkdtemp(join(tmpdir(), 'brighttax-mutation-'));
  const file = join(temp, 'result.json');
  args.push('--outputFile', file);
  let report;
  try {
    await promisify(execFile)(process.execPath, args, {
      env: { ...process.env, BRIGHTTAX_MISTAKE: String(i) }, maxBuffer: 4_000_000,
    });
  } catch (error) {
    if (error.code !== 1) throw error;
  } finally {
    try { report = JSON.parse(await readFile(file, 'utf8')); }
    finally { await rm(temp, { recursive: true }); }
  }
  if (!report.numTotalTests || report.testResults.some(file => !file.assertionResults.length))
    throw Error('Incomplete test run for ' + i);
  return report;
}

if (index === undefined) {
  const baseline = await run(-1);
  if (!baseline.success) throw Error('Fix the original tests first.');
  let caught = 0;
  // One Vitest worker per isolated source change.
  const batch = 6;
  for (let start = 0; start < mistakes.length; start += batch) {
    await Promise.all(mistakes.slice(start, start + batch).map(async ([file, before], offset) => {
      const i = start + offset;
      const result = await run(i);
      if (result.numTotalTests !== (i === 0 ? 1 : baseline.numTotalTests)) throw Error('Changed test count');
      if (result.numFailedTests > 0) caught++;
      else console.error('Missed', file, before);
    }));
  }
  console.log(caught + ' of ' + mistakes.length + ' isolated mistakes caught.');
  if (caught !== mistakes.length) process.exitCode = 1;
}
