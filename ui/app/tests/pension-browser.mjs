import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';

export const pensionCases = readdirSync('tests/returns', {recursive:true, encoding:'utf8'})
  .filter(file => file.endsWith('.json') && /^(pensions|seniors|pension-stops)\/|^app-pensions\/0[123]|^rrsp-income\/0[13457]|^spousal-plan\/06|^t4a-students\/0[23457]/.test(file))
  .sort().map((file,i) => [file.slice(0,-5), [390,768,1280][i%3]]);

export const pensionTopics = input => ['t4aOas','t4aP','t4aSlips','t4rifSlips','t4rspSlips']
  .filter(id => Array.isArray(input[id]) ? input[id].length : input[id]);

export async function enterPensions(page,input,{ field,radio,go,next,type,fit,select,activate }) {
  for (const id of pensionTopics(input)) {
    const list = Array.isArray(input[id]);
    if (id === 't4rifSlips' || id === 't4rspSlips') {
      assert.match(await page.locator('form').innerText(), /Leave out box 35.*Leave out the annuity purchase in box 37/);
      assert.doesNotMatch(await page.locator('#row-0 > details.boxes:last-of-type > summary').innerText(), /35|37/);
    }
    for (const [i, slip] of (list ? input[id] : [input[id]]).entries()) {
      if (i) await go('add');
      const at = id + '.' + (list ? i + '.' : '');
      const section = '#row-' + i;
      assert.ok(await field(at + 'reviewed').isDisabled());
      assert.ok(await page.locator(section + ' > .grid input').count() <= 4);
      for (const group of await page.locator(section + ' > details.boxes > summary').all()) await activate(group);
      await page.locator('[name="' + at + 'reviewed"]:enabled').waitFor();
      for (const [key,value] of Object.entries(slip))
        if (/^box\d+$/.test(key) && value != null) await type(at + key,value);
      if (slip.box018Plan) await select(at + 'box018Plan',slip.box018Plan);
      if (id === 't4aSlips') await radio(at + 'hasOtherBoxes');
      if (id === 't4rifSlips' || id === 't4rspSlips') await radio(at + 'spousal',slip.spousal ?? false);
      if (id === 't4rspSlips') {
        await radio(at + 'hasOtherAmounts');
        await radio(at + 'meetsConditions',slip.meetsConditions);
      }
      await activate(field(at + 'reviewed'));
    }
    assert.equal(await field(id + '.marked').count(),3);
    await radio(id + '.marked');
    if (!list) await activate(field(id + '.single'));
    await activate(field(id + '.latest'));
    if (!list) await radio(id === 't4aOas' ? 'questions.oldAgeSecurity' : 'questions.cppBenefits');
    if (await field('pensionFromSpouseDeath').count()) await radio('pensionFromSpouseDeath');
    await fit();
    await next();
    if (id === 't4aP' && input.cppElection) {
      const {receivedRetirementPensionAllYear,status,month} = input.cppElection;
      assert.doesNotMatch(await page.locator('form').textContent(), /electedBefore2025|electedIn2025|revokedIn2025/);
      assert.equal(await page.locator('option[value="1"]').innerText(),'January');
      await radio('cppElection.receivedRetirementPensionAllYear',receivedRetirementPensionAllYear);
      await radio('cppElection.status',status);
      if (month) await select('cppElection.month',String(month));
      await fit();
      await next();
    }
  }
  if (input.t4aSlips?.some(s => Number(s.box105))) {
    await radio('scholarships.program',!!input.scholarships);
    if (input.scholarships) {
      for (const key of ['fullTimeExempt','partTimeAwards','partTimeCosts']) await type('scholarships.' + key,input.scholarships[key]);
      await radio('scholarships.meetsConditions',input.scholarships.meetsConditions);
    }
    await fit();
    await next();
  }
}

export async function pensionReview(open,controls) {
  const page = await open(390);
  const { field,select,radio,go,next,type,fit } = controls(page);
  const at = 't4aSlips.0.';
  const review = field(at + 'reviewed');
  const marked = 't4aSlips.marked';
  const latest = field('t4aSlips.latest');
  const refused = async (name,reason) => {
    await next();
    assert.equal(await page.locator(':focus').getAttribute('name'),name);
    assert.match(await page.locator('.error').innerText(),reason);
    assert.equal(await page.locator('output,[data-line]').count(),0);
  };
  try {
    await go('start');
    await select('province','Saskatchewan');
    await type('birthYear','1950');
    await select('birthMonth','4');
    await radio('residentOfSaskatchewanAllYear',true);
    await radio('questions.livedOutsideSaskatchewanAtEndOf2024');
    await select('maritalStatus','single');
    for (const name of ['statusChangedIn2025','children','hasDependants']) await radio(name);
    await next();
    await field('year-t4aSlips').click();
    await next();
    await next();
    await page.locator('summary').click();
    await page.locator('[name=listReviewed]:enabled').waitFor();
    await field('listReviewed').click();
    await next();
    assert.match(await page.locator('form').innerText(), /Box 135 stays off this slip.*Medical expenses/);
    assert.match(await page.locator('form').innerText(), /A CPP survivor pension in T4A\(P\) box 15 goes on the CPP page. It does not count here./);
    const groups = await page.locator('#row-0 > details.boxes > summary').all();
    assert.equal(groups.length,2);
    await groups[0].click();
    assert.ok(await review.isDisabled());
    await groups[1].click();
    await page.locator('[name="t4aSlips.0.reviewed"]:enabled').waitFor();
    await type(at + 'box018','0.00');
    assert.equal(await field(at + 'box018Plan').count(),0);
    await field(at + 'box018').fill('0.01');
    await select(at + 'box018Plan','unsure');
    await radio(at + 'hasOtherBoxes');
    await review.click();
    await radio(marked,'unsure');
    await radio('pensionFromSpouseDeath');
    await refused(marked,/issuer/);
    await radio(marked);
    await refused('t4aSlips.latest',/duplicate/);
    await radio(marked,true);
    await refused('t4aSlips.latest',/cancelled or replaced/);
    await latest.click();
    await refused(at + 'box018Plan',/payer/);
    await select(at + 'box018Plan','yes');
    assert.ok(!await review.isChecked());
    await type(at + 'box048','0.01');
    await refused(at + 'box048',/business or farming/);
    await fit();
    await go('add');
    assert.ok(!await latest.isChecked());
    const second = 't4aSlips.1.';
    await type(second+'box016','8000');
    await type(second+'box018','514.20');
    await select(second+'box018Plan','yes');
    await radio('pensionFromSpouseDeath');
    await field(second+'box018').evaluate(n=>{ n.focus(); n.setSelectionRange(n.value.length,n.value.length); });
    await page.key('Backspace');
    await page.type('0');
    await page.key('Tab');
    assert.equal(await field(second+'box018Plan').inputValue(),'yes');
    assert.ok(await page.locator('[name="pensionFromSpouseDeath"][value="false"]').isChecked());
    await field(second+'box018').fill('514.21');
    await page.key('Tab');
    assert.equal(await field(second+'box018Plan').inputValue(),'');
    assert.equal(await page.locator('[name="pensionFromSpouseDeath"]:checked').count(),0);
    await go('remove:0');
    await go('confirm-removal');
    assert.equal(await field(at + 'box016').inputValue(),'8000');
    assert.equal(await field(at + 'box048').inputValue(),'');
    await page.locator('main[aria-busy="false"]').waitFor();
    await page.reload();
    await go('start');
    assert.equal(await field(at + 'box016').inputValue(),'8000');
    await go('remove:0');
    await go('confirm-removal');
    assert.equal(await page.locator('h1').innerText(),'Your slips');
    assert.ok(!await field('topic-t4aSlips').isChecked());
    console.log('Pension copy checks, amended, unsure, box 018, unsupported fees, reload and removal passed');
  } finally { await page.close(); }
}
