import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';

export const pensionCases = readdirSync('tests/returns', {recursive:true, encoding:'utf8'})
  .filter(file => file.endsWith('.json') && /^foreign-pension\/0[1246]|^foreign-pension-tax\/0([1234]|5b)|^(pensions|seniors|pension-stops)\/|^app-pension-couples\/|^app-pensions\/|^rrsp-income\/0[13457]|^spousal-plan\/06|^t4a-students\/0[23457]/.test(file))
  .sort().map((file,i) => [file.slice(0,-5), [390,768,1280][i%3]]);

export const pensionTopics = input => ['t4aOas','t4aP','t4aSlips','t4rifSlips','foreignPensions','t4rspSlips']
  .filter(id => Array.isArray(input[id]) ? input[id].length : input[id]);

export async function enterPensions(page,input,{ field,radio,go,next,type,fit,select,activate }) {
  for (const id of pensionTopics(input)) {
    if (id === 'foreignPensions') {
      for (const [i,pension] of input[id].entries()) {
        if (i) await go('add');
        const at = id + '.' + i + '.';
        await type(at + 'country',pension.country);
        await radio(at + 'kind',pension.kind);
        await type(at + 'amount',pension.amount);
        if (pension.taxPaid != null) await type(at + 'taxPaid',pension.taxPaid);
        for (const box of await page.locator('[name^="' + at + 'meetsConditions-"]').all()) await activate(box);
        if (pension.longTerm != null) await radio(at + 'longTerm',pension.longTerm);
        if (pension.exemptAmount != null) await type(at + 'exemptAmount',pension.exemptAmount);
        const ukRefund = pension.country === 'GBR' && pension.sourceExempt === true && pension.taxPaid;
        if (ukRefund) assert.match(await page.locator('form').innerText(), /choose Yes even if tax was taken off/);
        if (pension.sourceExempt != null && await field(at + 'sourceExempt').count()) await radio(at + 'sourceExempt',pension.sourceExempt);
        if (ukRefund) assert.equal(await field(at + 'eligibleTax').count(),0);
        if (pension.eligibleTax != null) await type(at + 'eligibleTax',pension.eligibleTax);
        for (const box of await page.locator('[name^="' + at + 'taxConditions-"]').all()) await activate(box);
      }
      for (const [i,pension] of input[id].entries()) {
        const path = id + '.' + i + '.sourceExempt';
        if (pension.country === 'GBR' && input.foreignPensions.length === 3 && !pension.taxPaid) {
          // app-pensions 04 has no U.K. tax or credit country.
          assert.equal(await field(path).count(),0);
        } else if (pension.sourceExempt != null && !await page.locator('[name="' + path + '"]:checked').count()) await radio(path,pension.sourceExempt);
      }
      for (const q of await page.locator('#pension-investments input[value=false]').all()) {
        const path = await q.getAttribute('name');
        const [topic, index] = path.split('.');
        assert.equal(typeof input[topic][index].treatyExempt,'boolean');
        await radio(path,input[topic][index].treatyExempt);
      }
      await fit();
      await next();
      continue;
    }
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
      if (id === 't4aP' && slip.box21 != null) {
        assert.equal(await field(at + 'box21').getAttribute('inputmode'),'numeric');
        assert.match(await page.locator('label[for="t4aP.box21"]').innerText(),/Number of months – disability/);
        assert.equal(await field(at + 'box21').inputValue(),'');
      }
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
    await type(at + 'box020','0.01');
    await refused(at + 'box048',/cannot combine commissions/);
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
    for (const delayed of [true,false]) {
      await page.locator('main[aria-busy="false"]').waitFor();
      if (delayed) await page.evaluate(() => new Promise(ready => {
        // Keep this lock until the document goes away. The ordinary
        // writer cannot complete before the reload.
        navigator.locks.request('brighttax.app.2025.v1', () => new Promise(() => ready(true)));
      }));
      const amount = delayed ? '514.21' : '514.22';
      await field(second+'box018').fill(amount);
      if (!delayed) await page.locator('main[aria-busy="false"]').waitFor();
      await page.reload();
      await go('start');
      assert.equal(await field(second+'box018').inputValue(),amount);
      assert.equal(await field(second+'box018Plan').inputValue(),'');
      assert.equal(await page.locator('[name="pensionFromSpouseDeath"]:checked').count(),0);
      assert.equal(await page.locator('output,[data-line]').count(),0);
      if (delayed) {
        await select(second+'box018Plan','yes');
        await radio('pensionFromSpouseDeath');
      }
    }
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
    console.log('Pension copy checks, amended, unsure, box 018, mixed fees and commissions, reload and removal passed');
  } finally { await page.close(); }
}

export async function reviewForeign(page,input,{field,radio,type,next,go,fit}) {
  await go('back');
  const at = 'foreignPensions.0.';
  const key = at + 'eligibleTax';
  const amount = input.foreignPensions[0].eligibleTax;
  const source = at + 'sourceExempt';
  const blocked = async (name,message) => {
    await next();
    assert.equal(await page.locator(':focus').getAttribute('name'),name);
    assert.match(await page.locator('.error').innerText(),message);
    assert.equal(await page.locator('output,[data-line]').count(),0);
  };
  const text = await page.locator('main').innerText();
  assert.match(text,/Use GBR for the United Kingdom/);
  assert.match(text,/Choose Social security for U.S. Social Security. Choose Other pension for all other pensions, including the UK State Pension./);
  assert.doesNotMatch(text,/foreign tax assessment|\$10,000 pension/);
  for (const summary of await page.locator('main summary').all())
    if (/Which tax records to use|Treaty limit example/.test(await summary.innerText())) await summary.click();
  assert.match(await page.locator('main').innerText(),/foreign tax assessment/);
  assert.match(await page.locator('main').innerText(),/\$10,000 pension/);
  await radio(source,true);
  assert.equal(await field(key).count(),0);
  assert.ok((await page.locator('main').innerText()).includes(amount));
  await blocked(source,/Clear the earlier tax/);
  await page.locator('main[aria-busy="false"]').waitFor();
  await page.reload();
  await go('start');
  await go('focus:' + source);
  assert.equal(await page.locator(':focus').getAttribute('name'),source);
  await radio(source,false);
  assert.equal(await field(key).inputValue(),amount);
  await radio(source,true);
  await go('clear-amount:' + key);
  await radio(source,false);
  assert.equal(await field(key).inputValue(),'');
  await blocked(key,/Answer|amount/);
  await go('unsure:' + key);
  await blocked(key,/final tax/);
  await go('unsure:' + key);
  await type(key,amount);
  for (const item of await page.locator('[name^="' + at + 'taxConditions-"]').all()) {
    if (!await item.isChecked()) await item.click();
  }
  const check = field(at + 'taxConditions-0');
  await check.click();
  await next();
  assert.equal(await page.locator('.unticked').count(),1);
  await go('focus:' + at + 'taxConditions-0');
  await check.click();
  await go('add');
  await type('foreignPensions.1.country','USA');
  await radio('foreignPensions.1.kind','socialSecurity');
  await type('foreignPensions.1.amount','6000.00');
  for (const item of await page.locator('[name^="foreignPensions.1.meetsConditions-"]').all()) await item.click();
  await radio('foreignPensions.1.longTerm','unsure');
  await blocked('foreignPensions.1.longTerm',/Social Security/);
  await go('remove:1');
  await go('confirm-removal');
  assert.equal(await field(key).inputValue(),amount);
  await fit();
  await next();
  console.log('Foreign treaty edits, earlier money, Unsure, tax ticks, reload and two pensions passed');
}
