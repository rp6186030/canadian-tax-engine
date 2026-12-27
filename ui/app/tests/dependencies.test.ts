import { expect, test } from 'vitest';
import { ids, pageFor, type Page } from '../answers';
import { confirmations, decisions } from '../claims';
import { invalidateAnswers, dependencies, rulesFor } from '../dependencies';
import { about, fresh } from '../employee';
import { rrsp, slips, spec, isSlip } from '../slips';

test('each saved control outside the printed boxes has an explicit rule, even when independent', () => {
  const rules = rulesFor(fresh().draft,'');
  for (const path of [...about,...ids.map(id=>'questions.'+id), ...confirmations,...decisions,
    ...Object.keys(rrsp).map(key=>'rrsp.'+key), 'listReviewed','checked','first','last','deduction','studentLoanInterest',
    't4Slips.#.claim85','t4Slips.#.portion85','t5Slips.latest','t3Slips.latest','benefits.skippedQuestion',
    't3Conditions','foreignIncomeConditions','foreignTaxConditions','jointInvestmentConditions',
    ...Object.keys(slips).flatMap(id=>isSlip(id) ? ['confirmed',spec(id).check,
      ...(spec(id).common.includes('joint') ? ['joint','treatyExempt'] : [])].map(k=>id+'.#.'+k) : [])])
    expect(rules.has(path),path).toBe(true);
});

test('changing each source clears its answer and reopens its page without deleting amounts or unrelated answers', () => {
  for (const [pattern,sources] of Object.entries(dependencies)) for (const source of sources) {
    const s = fresh();
    s.draft.selected = ['t3Slips','t4Slips','t5Slips','t4eSlips'];
    for (const id of s.draft.selected) if (isSlip(id)) {
      s.slips[id].push('');
      s.draft.counts[id] = 1;
    }
    const d = s.draft;
    d.counts['benefits.children'] = d.counts.dependentChildren = 1;
    const target = pattern.replace('#','0');
    const change = source.replace('#','0').replace('*.selected','t4Slips.selected')
      .replace(/\.\*\*$/,'.box14').replace(/\.\*$/,'.0.box14').replace('.*.', '.0.');
    const owner = target.split('.')[0]!;
    const page = target === 'listReviewed' ? 'pick' : target === 'checked' ? 'scope' : pageFor(target,d.selected) as Page;
    const slip = isSlip(owner) && target.endsWith('.confirmed') ? s.slips[owner] : undefined;
    if (slip) slip[0] = 'done';
    else if (target === 'listReviewed') s.list = 'done';
    else if (target === 'checked') s.checked = 'done';
    else {
      d.values[target] = 'true';
      d.ticks[target] = {sentence:true};
      d.subjects[target] = 'old';
    }
    d.finished[page] = 'done';
    d.values['medicalExpenses.expenses'] = '1800';
    d.values['questions.foreignPropertyReporting'] = 'false';
    invalidateAnswers(s,change);
    const message = change+' → '+target;
    const saved = slip ? slip[0] : target === 'listReviewed' ? s.list : target === 'checked' ? s.checked : d.values[target];
    expect(saved,message).toBeFalsy();
    expect(d.ticks[target],message).toBeUndefined();
    expect(d.subjects[target],message).toBeUndefined();
    expect(d.finished[page],message).toBeUndefined();
    expect(d.values['medicalExpenses.expenses']).toBe('1800');
    expect(d.values['questions.foreignPropertyReporting']).toBe('false');
  }
});
