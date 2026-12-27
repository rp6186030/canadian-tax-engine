// Run after npm run app:build. Drive the installed Chrome through the visible controls.
import { runnerImport } from 'vite';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { readdirSync, readFileSync, mkdtempSync, rmSync, symlinkSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { enterPensions, reviewForeign, pensionReview, pensionCases, pensionTopics } from './pension-browser.mjs';
import { launch } from './chrome.mjs';

// Run the engine separately in Node to check even the rows omitted on paper.
const { module: { directRows } } = await runnerImport('./ui/app/tests/direct-rows.ts',{configFile:false});
const url = new URL('../dist/BrightTax.html', import.meta.url).href;
const errors = [];
const temporary = () => mkdtempSync(join(tmpdir(), 'brighttax-'));
const folder = temporary();
const browser = launch(folder, url, errors);
const read = file => JSON.parse(readFileSync('tests/returns/' + file + '.json', 'utf8'));
const clean = text => text.replace(/[$,]/g, '');

const open = width => browser.newPage(width);

function controls(page, keyboard = false) {
  const tabTo = async target => {
    for (let i = 0; i < 180; i++) {
      const state = await target.evaluate(n => n === document.activeElement ? 'here' :
        n.type === 'radio' && n.name === document.activeElement?.name ? 'group' : 'tab');
      if (state === 'here') return;
      await page.key(state === 'group' ? 'ArrowRight' : 'Tab');
    }
    throw Error('Tab could not reach ' + target);
  };
  const activate = async target => {
    if (!keyboard) return target.click();
    await tabTo(target);
    await page.key('Space');
  };
  const field = name => page.locator('[name="' + name + '"]');
  const radio = (name, yes = false) => activate(page.locator('[name="' + name + '"][value="' + yes + '"]'));
  const go = action => activate(page.locator('[data-go="' + action + '"]'));
  const next = () => go('next');
  const type = async (name, text) => {
    if (keyboard) await tabTo(field(name));
    else await field(name).click();
    await page.type(String(text));
    assert.ok((await field(name).inputValue()).includes(String(text)), 'Typed text missing from ' + name);
  };
  const fit = async () => {
    if (keyboard) await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('body, body *:not(svg, svg *)'));
      const sizes = nodes.map(n => parseFloat(getComputedStyle(n).fontSize));
      nodes.forEach((n, i) => { n.style.fontSize = sizes[i] * 2 + 'px'; });
    });
    for (const a of await page.locator('a[href]').all()) {
      assert.match(await a.getAttribute('href'), /^https:\/\/(www\.)?(canada|saskatchewan)\.ca\//);
      assert.equal(await a.getAttribute('target'), '_blank');
      const url = new URL(await a.getAttribute('href'));
      assert.equal(url.search + url.hash, '');
      assert.match(await a.innerText(), /opens (canada|saskatchewan)\.ca/);
      assert.equal(await a.getAttribute('rel'), 'noopener noreferrer');
    }
    const { width, scroll, title } = await page.evaluate(() =>
      ({ width: innerWidth, scroll: document.documentElement.scrollWidth, title: document.title }));
    assert.ok(scroll <= width, title + ' overflow at ' + width + 'px to ' + scroll);
    if (keyboard) await page.evaluate(() => document.querySelectorAll('[style]').forEach(n => n.style.removeProperty('font-size')));
  };
  const select = async (name, value) => {
    if (!keyboard) return field(name).selectOption(value);
    const option = await page.locator('[name="' + name + '"] option[value="' + value + '"]').textContent();
    await tabTo(field(name));
    await page.type(option);
    assert.equal(await field(name).inputValue(), value);
  };
  async function boxes(i) {
    const groups = await page.locator('#row-' + i + ' > details.boxes > summary').all();
    assert.ok(groups.length);
    for (const group of groups) {
      assert.match(await group.innerText(), /\d/);
      if (!await group.evaluate(n => n.parentNode.open)) await activate(group);
    }
    await page.locator('[name="slip-' + i + '"]:enabled').waitFor();
  }
  return { field, radio, go, next, type, fit, select, activate, boxes };
}

async function run(file, width, stop = false, correction = '') {
  const page = await open(width);
  const keyboard = file === 'pensions/02-employer-pension-oas-cpp-at-70' || file === 'app-family/02-married-partner-amount' || file === '01-no-tax' || file === 'app-slips/02-t4e-only' || file === 'no-t4/04-interest-donations';
  const { field, radio, go, next, type, fit, select, activate, boxes } = controls(page, keyboard);
  const { input, lines, benefitLines = [], compare, expect } = read(file);
  const replaceChild = correction==='replacement';
  const medical = correction.startsWith('medical');
  const reverse = correction.endsWith('reverse');
  if (replaceChild) {
    delete input.benefits;
    input.dependentChildren=[{netIncome:'0',claim:'childAmount'},{netIncome:'0',claim:'eligibleDependant'}];
  } else if (correction) {
    if (medical) {
      input.partner.claimPartnerAmount=false;
      input.t4Slips[0].box14=reverse?'45000':'80000';
    } else {
      delete input.medicalExpenses;
      delete input.benefits;
      input.birthYear=1955;
      input.birthMonth=11;
      input.partner={netIncome:reverse?'58000':'59500',claimPartnerAmount:false};
      Object.assign(input.t4Slips[0],{box14:'60000',box16:'3361.75',box24:'60000',box26:'60000'});
      input.dependentChildren.splice(1,0,{netIncome:'0.00',claim:'none'});
    }
  }
  const family = !!input.partner && !!input.dependentChildren?.length;
  const claims = ['partner','dependentChildren','partnerTransfers','investmentExpenses','donations','medicalExpenses','tuition','studentLoanInterest','taxInstalments','benefits'].filter(k => (input[k] != null && k !== 'dependentChildren') ||
    k === 'dependentChildren' && input[k]?.length || k === 'partnerTransfers' && family);
  const topics = ['t4Slips','t5Slips','t3Slips','otherInterest','dividendsWithoutSlip','t4eSlips','t5007Slips']
    .filter(id => Array.isArray(input[id]) ? input[id].length : input[id]);
  try {
    await fit();
    await go('start');
    await select('province', 'Saskatchewan');
    await type('birthYear', input.birthYear);
    await select('birthMonth', String(input.birthMonth));
    await radio('residentOfSaskatchewanAllYear', true);
    await radio('questions.livedOutsideSaskatchewanAtEndOf2024');
    await select('maritalStatus', input.maritalStatus ?? 'single');
    for (const key of ['statusChangedIn2025', 'children', 'hasDependants']) await radio(key,key==='children' && !!input.dependentChildren?.length);
    await fit();
    await next();
    for (const id of [...topics,...pensionTopics(input)]) await activate(field('year-' + id));
    await fit();
    await next();
    for (const id of claims) if (!['partner','dependentChildren'].includes(id) && !(id === 'partnerTransfers' && family))
      await activate(field('year-' + id));
    if (input.rrsp) await activate(field('year-rrsp'));
    await fit();
    await next();
    if (file.startsWith('pension-stops/01'))
      assert.match(await page.locator('main').innerText(),/Leave out a T4RSP or T4RIF with amounts only in box 35 or 37/);
    assert.ok(await field('listReviewed').isDisabled());
    await activate(page.locator('summary'));
    await page.locator('[name=listReviewed]:enabled').waitFor();
    await fit();
    if (input.partner) assert.match(await page.locator('main').innerText(),/leaves out pension splitting/);
    if (input.pensionSplit || input.spousalPlan) {
      const topic = input.pensionSplit ? 'pensionSplit' : 'spousalPlan';
      await activate(field('topic-'+topic));
      await activate(field('listReviewed'));
      await next();
      assert.match(await page.locator('.error').innerText(), /Pension splitting|Spousal RRSP/);
      assert.equal(await page.locator('output,[data-line]').count(),0);
      return console.log(file,'named stop before an estimate',topic);
    }
    await activate(field('listReviewed'));
    await next();
    for (const id of topics) {
      if (id === 'otherInterest' || id === 'dividendsWithoutSlip') {
        await radio(id+'.joint',input[id].joint ?? false);
        for (const [key,value] of Object.entries(input[id])) if (key !== 'joint') await type(id+'.'+key,value);
        if (await field('jointInvestmentConditions').count()) {
          assert.equal(input.jointInvestmentConditions,true);
          await radio('jointInvestmentConditions',true);
        }
        await fit();
        await next();
        continue;
      }
      if (id === 't5007Slips') {
        for (const [i,slip] of input[id].entries()) {
          if (i) await go('add');
          const at = id+'.'+i+'.';
          for (const box of ['box10','box11']) if (slip[box] != null) await type(at+box,slip[box]);
          await select(at+'box13',i ? 'A':'O');
          assert.equal(slip.box11NeedsReview,false);
          if (await field(at+'box11NeedsReview').evaluate(el=>el.type) === 'checkbox') await activate(field(at+'box11NeedsReview'));
          else await radio(at+'box11NeedsReview');
          await activate(field('slip-'+i));
        }
        await activate(field('t5007Slips.latest'));
        await fit();
        await next();
        continue;
      }
      if (id === 't5Slips' && file === 'no-t4/02-interest-under-basic') {
        // Remove the middle row and check the final T5 with and without a royalty.
        await type('t5Slips.0.box13', '10000.00');
        await radio('t5Slips.0.joint');
        await radio('t5Slips.0.hasOtherBoxesOrCodes');
        await boxes(0);
        await activate(field('slip-0'));
        await go('add');
        await type('t5Slips.1.box13', '9999');
        await go('add');
        await type('t5Slips.2.box13', '456.78');
        await radio('t5Slips.2.joint', true);
        await radio('t5Slips.2.hasOtherBoxesOrCodes');
        await boxes(2);
        await activate(field('slip-2'));
        await go('remove:1');
        await go('confirm-removal');
        assert.equal(await field('t5Slips.0.box13').inputValue(), '10000.00');
        assert.equal(await field('t5Slips.1.box13').inputValue(), '456.78');
        assert.ok(await page.locator('[name="t5Slips.1.joint"][value=true]').isChecked());
        assert.ok(await field('slip-1').isChecked());
        assert.equal(await field('t5Slips.2.box13').count(), 0);
        await go('remove:1');
        await go('confirm-removal');
        await boxes(0);
        await type('t5Slips.0.box17', '1');
        await activate(field('slip-0'));
        await next();
        assert.equal(await page.locator(':focus').getAttribute('name'), 't5Slips.0.box17');
        assert.match(await page.locator('.error').innerText(), /Royalties/);
        assert.equal(await page.locator('[data-line],output').count(), 0);
        await field('t5Slips.0.box17').fill('');
        await field('t5Slips.0.box13').fill('');
      }
      for (const [i, slip] of input[id].entries()) {
        if (i) await go('add');
        const at = id + '.' + i + '.';
        if (id === 't5Slips' || id === 't3Slips') await radio(at + 'joint', slip.joint ?? (slip[id === 't3Slips' ? 'box18':'box23'] === '2'));
        await boxes(i);
        if (id === 't4eSlips') assert.match(await page.locator('main').innerText(), /printed 0.00/);
        for (const [key, value] of Object.entries(slip)) {
          if (value == null || ['joint','treatyExempt'].includes(key)) continue;
          if (key === 'box28') {
            for (const [kind, checked] of Object.entries(value)) if (checked) await activate(field(at + key + '.' + kind));
          } else if (key.startsWith('has')) assert.equal(value, false);
          else if (await field(at+key).evaluate(el => el?.tagName) === 'SELECT') await select(at+key, stop && key === 'box10' ? 'QC' : value);
          else await type(at + key, value);
        }
        if (slip.box85) {
          await radio(at + 'claim85', !!input.medicalExpenses);
          if (input.medicalExpenses) {
            assert.equal(await field(at+'portion85').inputValue(),'');
            await type(at+'portion85',slip.box85);
          }
        }
        const check = at + (id === 't4eSlips' ? 'hasStoppingBoxes' : 'hasOtherBoxesOrCodes');
        const exceptions = await page.locator('[name="' + check + '"][value=true]').evaluate(n => {
          const field = n.closest('fieldset');
          return [...field.children].slice(1,-2).map(p => p.innerText).join(' ');
        });
        assert.ok(exceptions.includes({
          t4Slips: "Ignore your SIN (box 12), the pension plan registration number (box 50) and the employer's account number (box 54).",
          t5Slips: 'Ignore your SIN (box 22), transit number (box 28) and account number (box 29). Ignore box 27 if you converted every amount to Canadian dollars.',
          t3Slips: 'Ignore identification and account numbers, dates, and the usual codes for an original or amended slip issued to you alone or jointly.',
          t4eSlips: 'Ignore box 12. Never enter your SIN.',
        }[id]), exceptions);
        await radio(check);
        await activate(field('slip-' + i));
      }
      for (const box of await page.locator('#investment-checks input[type=checkbox]').all()) await activate(box);
      for (const q of await page.locator('#investment-checks input[value=false]').all()) {
        const path = await q.getAttribute('name');
        const [topic, index] = path.split('.');
        await radio(path, input[topic][index].treatyExempt);
      }
      await fit();
      await next();
    }
    await enterPensions(page,input,controls(page,keyboard));
    if (file.startsWith('foreign-pension-tax/01-')) await reviewForeign(page,input,controls(page));
    if (expect === 'T4RIF_BOX22_CONFLICT') {
      assert.match(await page.locator('.error').innerText(),/65 or older with T4RIF box 22.*11500.*13000/);
      assert.equal(await page.locator('output,[data-line]').count(),0);
      return console.log(file,'stopped at the conflicting T4RIF box 22 instructions');
    }
    if (input.rrsp) {
      const chosen = input.rrsp.amountToDeduct != null;
      await activate(page.locator('[name=deduction][value=' + (chosen ? 'amount':'maximum') + ']'));
      for (const [key,value] of Object.entries(input.rrsp)) if (value != null) await type('rrsp.' + key, value);
      await fit();
      await next();
    }
    for (const id of claims) {
      const data = input[id];
      const agree = async path => {
        const boxes = await page.locator('[name^="'+path+'-"]').all();
        assert.ok(boxes.length,path);
        for (const box of boxes) await activate(box);
      };
      if (id === 'studentLoanInterest' || id === 'taxInstalments') await type(id,data);
      else if (id === 'investmentExpenses') {
        for (const key of ['carryingCharges','interestExpenses','otherExpenses']) await type(id+'.'+key,data[key]);
        await radio(id+'.meetsConditions',data.meetsConditions);
      }
      else if (id === 'partner') {
        await type('nickname.partner','Partner A');
        await next();
        assert.equal(await page.locator(':focus').getAttribute('name'),'partner.netIncome');
        await type('partner.netIncome',data.netIncome);
        const rdsp = !!(data.rdspIncome || data.rdspRepayment);
        await radio('partner.hasRdsp',rdsp);
        if (rdsp) {
          for (const k of ['rdspIncome','rdspRepayment']) if (data[k]) await type('partner.'+k,data[k]);
          await activate(field('partner.confirm'));
        }
        await radio('partner.claimPartnerAmount',data.claimPartnerAmount);
        await radio('partner.caregiver',!!data.caregiver);
        if (data.claimPartnerAmount) await agree('partner.meetsConditions');
      } else if (id === 'dependentChildren') {
        for (const [i,child] of data.entries()) {
          if (i) await go('add-child');
          const at = 'dependentChildren.'+i+'.';
          await type('nickname.child'+i,'Child '+(i+1));
          await type(at+'netIncome',child.netIncome);
          if (!family) await select(at+'claim',child.claim);
          else assert.equal(await field(at+'claim').count(),0);
          await radio(at+'disabilityClaim');
        }
        if (family) {
          assert.match(await page.locator('main').innerText(),/lower taxable income.*26000/);
          const who = data.some(child=>child.claim==='childAmount') ? 'me' : input.partnerTransfers?.saskatchewan?.dependentChildren && Number(input.partnerTransfers.saskatchewan.dependentChildren) ? 'partner':'neither';
          await select('dependentChildren.claimant',who);
          if (file==='app-family/01-common-law-two-children') {
            for (const answer of ['yes','unsure']) {
              await select('dependentChildren.earlierClaim',answer);
              await next();
              assert.match(await page.locator('main').innerText(),/Check Schedule 5, even if you had a partner on December 31/);
              assert.equal(await page.locator(':focus').getAttribute('name'),'dependentChildren.earlierClaim');
            }
          }
          await select('dependentChildren.earlierClaim','no');
          if (who!=='neither') for (const [i,child] of data.entries())
            await radio('dependentChildren.'+i+'.included',who==='partner' || child.claim==='childAmount');
        }
        if (correction && !medical && !replaceChild) {
          assert.match(await page.locator('main').innerText(),/line 58210 for the children who qualify/);
          await go('remove-child:1');
          await go('confirm-removal');
          assert.equal(await field('dependentChildren.claimant').inputValue(),'me');
          assert.equal(await field('nickname.child1').inputValue(),'Child 3');
          for (const i of [0,1]) assert.ok(await page.locator('[name="dependentChildren.'+i+'.included"][value=true]').isChecked());
          await select('dependentChildren.earlierClaim','no');
        }
        if (input.eligibleDependantConditions) await agree('eligibleDependantConditions');
      } else if (id === 'partnerTransfers') {
        await radio('partnerTransfers.claim',!!data);
        if (!data && await field('partnerTransfers.taxableIncome').count())
          await type('partnerTransfers.taxableIncome',input.partner.netIncome); // Invented partner with no deductions after 23600.
        if (data) {
          if (await field('partnerTransfers.childCount').count()) await type('partnerTransfers.childCount',input.dependentChildren.length);
          await type('partnerTransfers.taxableIncome',data.taxableIncome);
          for (const key of ['ageAmount','pensionIncomeAmount','childCaregiver','disabilityAmount','tuitionTransferred'])
            if (Number(data.federal[key]) || Number(data.saskatchewan[key])) await activate(field('partnerTransfers.use.'+key));
          for (const region of ['federal','saskatchewan']) for (const [key,value] of Object.entries(data[region])) {
            const name = 'partnerTransfers.'+region+'.'+key;
            if (await field(name).count()) await type(name,value);
            else assert.equal(value,'0.00',name);
          }
          if (file==='app-family/04-married-child-amount-transfer') {
            await field('partnerTransfers.childCount').fill('1');
            await activate(field('partnerTransfers.confirm'));
            await next();
            assert.equal(await page.locator(':focus').getAttribute('name'),'partnerTransfers.childCount');
            await field('partnerTransfers.childCount').fill('2');
          }
          await activate(field('partnerTransfers.confirm'));
        }
      } else if (id === 'benefits') {
        await agree('benefits.stable');
        await radio('benefits.hasChildren',!!data.children?.length);
        if (data.ccb === 'yes') await agree('benefits.ccb');
        await agree('benefits.cgeb');
        if (data.under19Exception) await select('benefits.under19Exception',data.under19Exception);
        if (data.cgebPartner) await agree('benefits.cgebPartner');
        if (data.partnerSplitIncome) await select('benefits.partnerSplitIncome',data.partnerSplitIncome);
        await radio('benefits.newcomerInfo',!!data.newcomerInfo);
        for (const [i,child] of data.children.entries()) {
          const at = 'benefits.children.'+i+'.';
          if (!await field(at+'include').count()) await go('add-child');
          if (input.dependentChildren?.[i]) assert.equal(await field('nickname.july'+i).inputValue(),'Child '+(i+1));
          await radio(at+'include',true);
          assert.equal(await field(at+'birthYear').inputValue(),'');
          await type(at+'birthYear',child.birthYear);
          if (file==='benefits/03-couple-three-children' && !i) {
            await field(at+'birthYear').fill('2020');
            await field(at+'birthYear').fill(String(child.birthYear));
            assert.equal(await field(at+'birthMonth').count(),1);
            assert.equal(await field(at+'sharedCustody').count(),2);
            assert.equal(await field('nickname.july1').count(),1);
          }
          await select(at+'birthMonth',String(child.birthMonth));
          await radio(at+'sharedCustody',child.sharedCustody);
          if (child.ccb) await agree(at+'ccb');
          if (child.cgeb) await agree(at+'cgeb');
          if (child.disabilityTaxCredit) await select(at+'disabilityTaxCredit',child.disabilityTaxCredit);
          if (child.birthdayOnFirst) await select(at+'birthdayOnFirst',child.birthdayOnFirst);
        }
      } else if (id === 'medicalExpenses') {
        const checkPremiums = file === 'app-claims/01-employee-claims';
        await type('medicalExpenses.expenses',checkPremiums ? '1' : data.expenses);
        await radio('medicalExpenses.forOthers');
        for (const key of ['attendantOrFacilityCare','wageLossPlanIncome']) await radio(id + '.' + key,data[key]);
        await page.locator('fieldset[id="medicalExpenses.meetsConditions"] details summary').click();
        const ticks = await page.locator('fieldset input[type=checkbox]').all();
        for (const box of ticks) await activate(box);
        if (checkPremiums) {
          await next();
          assert.equal(await page.locator(':focus').getAttribute('name'),'medicalExpenses.expenses');
          assert.match(await page.locator('.error').innerText(),/less than the T4 box 85/);
          await field('medicalExpenses.expenses').fill('');
          await type('medicalExpenses.expenses', data.expenses);
          await radio('medicalExpenses.forOthers');
          await radio('medicalExpenses.attendantOrFacilityCare');
          for (const box of ticks) {
            assert.equal(await box.isChecked(),false);
            await activate(box);
          }
        }
        if (file === 'medical/05-supplement-at-max') {
          await activate(ticks[0]);
          await next();
          assert.equal(await page.locator('.unticked').count(),1);
          await go('focus:medicalExpenses.meetsConditions-0');
          assert.equal(await page.locator(':focus').getAttribute('name'),'medicalExpenses.meetsConditions-0');
          await activate(ticks[0]);
        }
      } else {
        if (id === 'tuition') {
          await radio('tuition.claimTraining',data.trainingCreditClaimed !== '0.00');
          await radio('tuition.transfer',data.transferredOut !== '0.00');
          await radio('tuition.disabilityOrImpairment',data.disabilityOrImpairment);
        }
        assert.ok(await field(id + '.confirm').isDisabled());
        await activate(page.locator('.claim-more summary'));
        await page.locator('[name="' + id + '.confirm"]:enabled').waitFor();
        for (const [key,value] of Object.entries(data)) {
          if (typeof value === 'boolean' || value === '0.00' && !['unusedFederal','unusedSaskatchewan','trainingCreditLimit'].includes(key)) continue;
          await type(id + '.' + key,value);
        }
        await activate(field(id + '.confirm'));
      }
      await fit();
      await next();
    }
    await radio('questions.employmentIncomeNotOnT4');
    let edited=false;
    for (let step = 0; await page.locator('.scope-group').count(); step++) {
      assert.ok(step < (correction ? 72 : 32), 'Last checks did not advance');
      const path=medical || replaceChild?'questions.otherPersonSplitIncome':'questions.childAmountExceptions';
      if (correction && await field(path).count()) {
        const text=await page.locator('main').innerText();
        if (replaceChild) assert.match(text,/Child 2 · 30400, 58160/);
        else if (medical) assert.equal(text.includes('Your partner · 45200'),edited!==reverse,text.slice(0,220));
        else {
          assert.ok(text.includes('Your line 26000 · $'+(!edited?'59,052.04':reverse?'54,052.04':'61,052.04')),text.slice(0,250));
          assert.ok(text.includes('Your partner’s line 26000 · $'+(reverse?'58,000.00':'59,500.00')));
        }
        assert.equal(await page.locator('[name="'+path+'"]:checked').count(),0);
        assert.equal(await page.locator('output,[data-line]').count(),0);
        if (edited) {
          await radio(path,!reverse);
          for (const no of await page.locator('.scope-group input[value=false]').all())
            if (await no.getAttribute('name')!==path && !await no.isChecked()) await activate(no);
          await next();
          assert.match(await page.locator('h1').innerText(),/Review/);
          await next();
          assert.equal(await page.locator('output').count(),reverse?1:0);
          return console.log('Before first Review, corrected',correction);
        }
        await radio(path,reverse);
        if (replaceChild) {
          for (let n=0;!await field('dependentChildren.1.netIncome').count();n++) {
            assert.ok(n<40);
            await go('back');
          }
          await go('remove-child:1');
          await go('confirm-removal');
          await page.locator('main[aria-busy=false]').waitFor();
          await page.reload();
          await go('start');
          await go('add-child');
          await type('nickname.child1','Replacement');
          await type('dependentChildren.1.netIncome','1000');
          await select('dependentChildren.1.claim','eligibleDependant');
          await radio('dependentChildren.1.disabilityClaim');
          for (const box of await page.locator('[name^="eligibleDependantConditions-"]').all()) await activate(box);
          await next();
          edited=true;
          continue;
        }
        await page.locator('main[aria-busy=false]').waitFor();
        await page.reload();
        await go('start');
        assert.ok(await page.locator('[name="'+path+'"][value='+JSON.stringify(String(reverse))+']').isChecked());
        for (let n=0;!await field('t4Slips.0.box14').count();n++) {
          assert.ok(n<40);
          await go('back');
        }
        await boxes(0);
        await field('t4Slips.0.box14').fill(medical?(reverse?'80000':'45000'):(reverse?'55000':'62000'));
        await activate(field('slip-0'));
        for (let n=0;!await page.locator('.scope-group').count();n++) {
          assert.ok(n<8,(await page.locator('main').innerText()).slice(-520));
          if (await field('medicalExpenses.expenses').count()) {
            await radio('medicalExpenses.wageLossPlanIncome');
            for (const box of await page.locator('fieldset input[type=checkbox]').all())
              if (!await box.isChecked()) await activate(box);
          }
          await next();
        }
        edited=true;
        continue;
      }
      await fit();
      if (await field('questions.foreignPropertyReporting').count()) {
        assert.match(await page.locator('main').innerText(), /foreign bank accounts.*non-registered foreign shares.*Canadian broker/);
        await radio('questions.foreignPropertyReporting');
      }
      for (const group of await page.locator('.scope-group').all()) {
        const single = await group.evaluate(node => !node.querySelector('button') && node.querySelector('input').name);
        if (single && !await page.locator('[name="' + single + '"]:checked').count()) await radio(single);
      }
      for (const button of await page.locator('button[data-go^="none:"]').all()) await activate(button);
      if (file.startsWith('rrsp-income/03') && await field('questions.rdspIncome').count()) {
        assert.match(await page.locator('main').innerText(), /T4RSP box 28 on slip 1/);
        for (const value of [true,'unsure']) {
          await radio('questions.rdspIncome',value);
          await next();
          assert.match(await page.locator('.error').innerText(),/RDSP rollover/);
          assert.equal(await page.locator('output,[data-line]').count(),0);
        }
        await radio('questions.rdspIncome');
      }
      await next();
    }
    assert.match(await page.locator('h1').innerText(), /Review/);
    await fit();
    await next();
    await fit();
    if (stop) {
      assert.match(await page.locator('main').innerText(), /Employment in Quebec/);
      assert.equal(await page.locator('output, [data-line]').count(), 0);
      await page.locator('button[data-go^="edit:"]').click();
      assert.equal(await page.locator(':focus').getAttribute('name'), 't4Slips.0.box10');
      await go('skip');
      assert.match(await page.locator('main').innerText(), /Still to finish/);
      assert.equal(await page.locator('output, [data-line]').count(), 0);
      console.log(file, 'with Quebec employment stopped without an amount');
      return;
    }
    if (file.startsWith('app-everyday/03')) {
      // Entering Canadian fees after the foreign T5 reopens only the
      // expense statements. All slip copies must remain confirmed.
      assert.equal(await page.locator('h1').innerText(),'T3 · Trust income');
      assert.ok(await field('slip-0').isChecked());
      const reopened = await page.locator('#investment-checks input[type=checkbox]:not(:checked)').all();
      assert.ok(reopened.length);
      for (const item of reopened) {
        assert.match(await item.evaluate(n=>n.closest('label').innerText),/not claiming.*expense/);
        await activate(item);
      }
      await next();
      await next();
    }
    const outcome = lines.find(l => l.form === 'T1' && l.line === '167').amount;
    const heading = outcome === '0.00' ? 'No refund or balance owing' : outcome.startsWith('-') ? 'Estimated refund' : 'Estimated balance owing';
    assert.equal(await page.locator('h1').innerText(), heading);
    if (outcome !== '0.00') assert.equal(clean(await page.locator('output').innerText()), outcome.replace('-', ''));
    assert.equal(await page.locator('.result-list li').evaluate(n => getComputedStyle(n, '::before').content), '"•"');
    assert.match(await page.locator('main').innerText(), /the former GST\/HST credit/);
    const summaries = await page.locator('.workings .form > summary').evaluateAll(nodes => nodes.map(n => n.textContent));
    assert.ok(summaries.every(text => text.includes(' · ')), summaries.join(', '));
    if (input.t4Slips?.length && lines.some(l => l.form === 'S8')) assert.ok(summaries.includes('Schedule 8 · CPP contributions'));
    const actual = await page.locator('.workings [data-line]').evaluateAll(rows => rows.map(row =>
      [row.dataset.form, row.dataset.part, row.dataset.line, row.querySelector('strong').textContent.replace(/[$,]/g, '')]));
    // Same convention as tests/returns/engine.test.ts. The handwritten
    // worksheets omit unused zeros, and ratio rows are not money or counts.
    const expected = [...lines,...benefitLines].filter(l => !l.ratio).map(l => [l.form, l.part ?? '', l.line, String(l.amount ?? l.count)]);
    const keyed = rows => new Map(rows.map(([form, part, line, value]) => [JSON.stringify([form, part, line]), value]));
    const onPage = keyed(actual), onPaper = keyed(expected);
    if (file.startsWith('app-pension-couples/') || file.startsWith('app-everyday/')) assert.deepEqual(onPage,keyed(directRows(file)));
    if (file.startsWith('app-pension-couples/03')) {
      assert.match(await page.locator('main').innerText(),/Ask the foreign tax authority about any tax it should return/);
      assert.ok(!actual.some(([form]) => form === 'T2209' || form === 'T2036'));
    }
    assert.equal(onPage.size, actual.length);
    let shared = 0;
    for (const key of new Set([...onPage.keys(), ...onPaper.keys()])) {
      if (compare === 'listed' && !key.includes('CGEB') && !onPaper.has(key)) continue;
      if (onPage.has(key) && onPaper.has(key)) shared++;
      assert.equal(onPage.get(key) ?? '0.00', onPaper.get(key) ?? '0.00', file + ' ' + key);
    }
    if (input.benefits) {
      assert.match(await page.locator('main').innerText(), /separate from your refund/);
      for (const { line, amount } of benefitLines.filter(l => l.line === 'Annual' || l.line.includes('-'))) {
        const label = line === 'Annual' ? 'yearly amount' : line;
        const rows = await page.locator('.row').evaluateAll(rows => rows.map(row => row.innerText));
        assert.ok(rows.some(row => row.includes(label) && row.replaceAll(',','').includes('$' + amount)), label);
      }
    }
    assert.ok(shared > 0 && (file.includes('/') || shared > 130));
    if (file === 'no-t4/01-no-income')
      assert.match(await page.locator('main').innerText(), /BrightTax found no tax, refund or balance/);
    await next();
    await fit();
    assert.equal(await page.locator('h1').innerText(), 'What to do next');
    await page.goBack();
    assert.equal(await page.locator('h1').innerText(), heading);
    if (file === 'benefits/05-one-child-shared-custody') {
      await go('edit:benefits:benefits.children.0.sharedCustody');
      assert.equal(await page.locator(':focus').getAttribute('name'),'benefits.children.0.sharedCustody');
      await go('back');
      await next();
    }
    if (file === 'benefits/03-couple-three-children') {
      await go('back');
      await go('edit:benefits');
      await go('remove-child:1');
      await go('confirm-removal');
      assert.equal(await field('nickname.july1').inputValue(),'Child 3');
      assert.equal(await field('benefits.children.1.birthYear').inputValue(),String(input.benefits.children[2].birthYear));
      assert.ok(await field('benefits.children.1.ccb-0').isChecked());
      await go('back');
      await go('edit:dependentChildren');
      await field('dependentChildren.0.netIncome').fill('100');
      assert.equal(await field('nickname.child1').count(),1);
      assert.equal(await field('nickname.child1').inputValue(),'Child 2');
      assert.equal(await field('nickname.child2').inputValue(),'Child 3');
      return console.log(file,width,heading,outcome,shared,'shared lines, independent lists');
    }
    if (file === 'app-family/04-married-child-amount-transfer') {
      await go('back');
      await go('edit:partnerTransfers');
      await radio('partnerTransfers.claim');
      await next();
      assert.match(await page.locator('main').innerText(), /chose not to include any unused amount/);
      await next();
      for (let i=0;await page.locator('.scope-group').count();i++) {
        assert.ok(i < 35);
        for (const answer of await page.locator('.scope-group input[value=false]').all())
          if (!await answer.isChecked()) await activate(answer);
        await next();
      }
      if ((await page.locator('h1').innerText()).includes('Review')) await next();
      assert.match(await page.locator('main').innerText(),/leaves out any unused Saskatchewan child amount/);
      await go('edit:partnerTransfers:partnerTransfers.claim');
      assert.equal(await page.locator(':focus').getAttribute('name'),'partnerTransfers.claim');
      return console.log(file,width,heading,outcome,shared,'shared lines, skipped transfer warning');
    }
    if (file === 'app-claims/01-employee-claims') {
      await go('back');
      await go('edit:benefits');
      const first = field('benefits.cgeb-0');
      const sentence = await first.evaluate(box => box.closest('label').innerText);
      await activate(first);
      await next();
      assert.match(await page.locator('#statement-warning').innerText(), /still see your tax estimate/);
      await go('anyway');
      await next();
      assert.equal(clean(await page.locator('output').innerText()), outcome.replace('-', ''));
      assert.equal(await page.locator('[data-form=CGEB]').count(),0);
      assert.ok((await page.locator('main').innerText()).includes(sentence));
      await go('edit:benefits:benefits.cgeb-0');
      assert.equal(await page.locator(':focus').getAttribute('name'),'benefits.cgeb-0');
      await go('skip-benefits');
      await next();
    }
    if (file === 'no-t4/05-interest-tuition') {
      const editYear = async year => {
        await go('edit:about');
        await field('birthYear').fill('');
        for (const digit of year) await page.type(digit);
        await next();
      };
      await go('back');
      await editYear('1991');
      await go('edit:scope');
      for (let step=0; !await field('questions.tuitionEligibilityUncertain').count();step++) {
        assert.ok(step<24);
        await next();
      }
      assert.ok(await page.locator('[name="questions.tuitionEligibilityUncertain"][value=false]').isChecked());
      while (await page.locator('.scope-group').count()) await next();
      await editYear('2010');
      await go('edit:tuition');
      assert.equal(await field('tuition.canadianFees').inputValue(),input.tuition.canadianFees);
      assert.equal(await field('tuition.confirm').isChecked(),false);
      assert.match(await page.locator('main').innerText(),/If you were under 16 at the end of 2025, leave out fees that qualify only under the occupational-skills rules\./);
      await go('skip');
      await go('edit:scope');
      for (let step=0; !await field('questions.tuitionEligibilityUncertain').count();step++) {
        assert.ok(step<24);
        for (const answer of await page.locator('.scope-group input[value=false]').all())
          if (!await answer.isChecked()) await activate(answer);
        await next();
      }
      assert.equal(await page.locator('[name="questions.tuitionEligibilityUncertain"]:checked').count(),0);
      return console.log(file,width,heading,outcome,shared,'shared lines, digit-by-digit tuition check');
    }
    if (file === 'app-claims/02-t5-turning-nineteen') {
      await go('back');
      await go('edit:about');
      await field('birthYear').fill('2008');
      await page.key('Tab');
      // The T5 has dividends. Return to adult age for the tax estimate.
      await field('birthYear').fill('2007');
      await select('birthMonth','10');
      await next();
      await go('edit:benefits');
      for (const prefix of ['stable','cgeb']) {
        for (const box of await page.locator('[name^="benefits.'+prefix+'-"]').all()) {
          assert.equal(await box.isChecked(),false);
          await activate(box);
        }
      }
      assert.equal(await field('benefits.under19Exception').inputValue(),'');
      await go('skip-benefits');
      await next();
      for (let i = 0; await page.locator('.scope-group').count(); i++) {
        assert.ok(i < 16);
        for (const key of ['interestFromPrivateDebtor','familyTransferInterest','familyDividendTransfers','capitalGainsSplitIncome','splitIncome'])
          if (await field('questions.'+key).count()) {
            assert.equal(await page.locator('[name="questions.'+key+'"]:checked').count(),0);
            await radio('questions.'+key);
          }
        await next();
      }
      await next();
      assert.match(await page.locator('main').innerText(),/unanswered about the exception for someone under 19/);
      for (const action of ['answer:benefits.stable:unsure','skip-benefits']) {
        await go('back');
        await go('edit:benefits');
        if (await page.locator('[data-go="resume-benefits"]').count()) await go('resume-benefits');
        await go(action);
        if (action !== 'skip-benefits') await next();
        await next();
        assert.equal(await page.locator('h1').innerText(), heading);
        assert.equal(await page.locator('[data-form=CGEB]').count(),0);
        assert.match(await page.locator('main').innerText(), action === 'skip-benefits'
          ? /you skipped the groceries benefit/ : /No benefit amount is shown/);
      }
    }
    if (file === 'app-slips/03-t5-t3-only') {
      await go('back');
      await go('edit:t3Slips');
      const names = ['t3Conditions-0','foreignIncomeConditions-0','foreignTaxConditions-0'];
      const left = [];
      for (const name of names) {
        left.push(await field(name).evaluate(box => box.closest('label').innerText));
        await activate(field(name));
      }
      await next();
      assert.equal(await page.locator('.unticked').count(), names.length);
      await go('focus:' + names[0]);
      assert.equal(await page.locator(':focus').getAttribute('name'), names[0]);
      await go('anyway');
      await next();
      const message = await page.locator('main').innerText();
      assert.equal(message.split('Check the conditions in the foreign income questions').length,2);
      assert.equal(await page.locator('output').count(),0);
      for (const sentence of left) assert.ok(message.includes(sentence));
      await go('edit:t3Slips:foreignTaxConditions-0');
      assert.equal(await page.locator(':focus').getAttribute('name'), names[2]);
    }
    if (!input.t4Slips?.length) return console.log(file, width, heading, outcome, shared, 'shared lines');
    await go('back');
    await go('edit:t4Slips');
    if (keyboard) await page.key('End');
    await field('t4Slips.0.box14').fill('54321.98');
    assert.equal(await field('slip-0').isChecked(), true);
    await page.key('Tab');
    assert.equal(await field('slip-0').isChecked(), false);
    await page.goBack();
    assert.match(await page.locator('main').innerText(), /Still to finish/);
    await page.goBack();
    assert.equal(await page.locator('output, [data-line]').count(), 0);
    assert.match(await page.locator('main').innerText(), /Still to finish/);
    await go('edit:t4Slips');
    assert.equal(await field('slip-0').isChecked(), false);
    if (file === 'app-claims/01-employee-claims') {
      await boxes(0);
      await field('t4Slips.0.box46').fill('200');
      await field('t4Slips.0.box85').fill('1200');
      await radio('t4Slips.0.claim85',true);
      await field('t4Slips.0.portion85').fill('600');
      await go('skip');
      await go('edit:medicalExpenses');
      assert.equal(await field('medicalExpenses.expenses').inputValue(),input.medicalExpenses.expenses);
      assert.equal(await page.locator('[name="medicalExpenses.wageLossPlanIncome"]:checked').count(),0);
      assert.match(await page.locator('main').innerText(), /eligible portion of box 85 · 600/);
      await go('skip');
      await go('edit:donations');
      assert.equal(await field('donations.confirm').isChecked(),false);
      assert.match(await page.locator('main').innerText(),/box 46 · 200 · already included/);
      await go('skip');
      await go('edit:about');
      await radio('questions.livedOutsideSaskatchewanAtEndOf2024',true);
      await next();
      await go('edit:tuition');
      assert.equal(await field('tuition.confirm').isChecked(),false);
      assert.equal(await page.locator('[name="tuition.claimTraining"]:checked').count(),1);
    }
    console.log(file, width, heading, outcome, shared, 'shared lines');
  } catch (error) {
    console.error(file, error, (await page.locator('main').innerText()).slice(-540));
    throw error;
  } finally { await page.close(); }
}

async function everydayReview() {
  const page=await open(390);
  const {field,radio,select,type,go,next,fit}=controls(page);
  const blocked=async pattern=>{
    await next();
    assert.match(await page.locator('main').innerText(),pattern);
    assert.equal(await page.locator('output,[data-line]').count(),0);
  };
  try {
    await go('start');
    await select('province','Saskatchewan');
    await type('birthYear','2008');
    await select('birthMonth','2');
    await radio('residentOfSaskatchewanAllYear',true);
    await radio('questions.livedOutsideSaskatchewanAtEndOf2024');
    await select('maritalStatus','single');
    for (const key of ['statusChangedIn2025','children','hasDependants']) await radio(key);
    await next();
    assert.match(await page.locator('main').innerText(),/under \$50/);
    for (const key of ['dividendsWithoutSlip','t5007Slips']) await field('year-'+key).click();
    await next();
    for (const key of ['investmentExpenses','taxInstalments']) await field('year-'+key).click();
    await next();
    await page.locator('summary').click();
    await page.locator('[name=listReviewed]:enabled').waitFor();
    await field('listReviewed').click();
    await next();
    const joint='dividendsWithoutSlip.joint';
    await radio(joint,'unsure');
    await blocked(/Check what share belongs to you/);
    await radio(joint,true);
    await type('dividendsWithoutSlip.other','0');
    await type('dividendsWithoutSlip.eligible','0.01');
    await radio('jointInvestmentConditions','unsure');
    await blocked(/Check each owner’s contributions/);
    await radio('jointInvestmentConditions',true);
    await radio(joint,false);
    assert.equal(await field('jointInvestmentConditions').count(),0);
    await radio(joint,true);
    assert.equal(await page.locator('[name=jointInvestmentConditions]:checked').count(),0);
    await radio('jointInvestmentConditions',true);
    await next();
    const at='t5007Slips.0.', code=at+'box13', check=at+'box11NeedsReview';
    await select(code,'C');
    await blocked(/This T5007 is cancelled/);
    await select(code,'Other or unsure');
    await type(at+'box11','500');
    assert.match(await page.locator('main').innerText(),/even if you were single at year-end/);
    assert.match(await page.locator('main').innerText(),/paid for someone else/);
    await radio(check);
    await field('slip-0').click();
    await field('t5007Slips.latest').click();
    await blocked(/Check the report code/);
    await select(code,'A');
    assert.match(await page.locator('main').innerText(),/Remove the copy this amended/);
    assert.ok(!await field('slip-0').isChecked());
    assert.ok(!await field('t5007Slips.latest').isChecked());
    await type(at+'box10','10.00');
    await select(code,'Blank on my slip');
    for (const answer of [true,'unsure']) {
      await radio(check,answer);
      await blocked(/cannot determine who should report/);
    }
    await radio(check);
    await field('slip-0').click();
    await blocked(/Check that each valid T5007/);
    await field('t5007Slips.latest').click();
    await next();
    const text=await page.locator('main').innerText();
    assert.match(text,/safety deposit box charges, student loan interest/);
    assert.match(text,/brokerage fees or commissions/);
    for (const key of ['carryingCharges','interestExpenses','otherExpenses']) await type('investmentExpenses.'+key,'0');
    assert.match(await page.locator('main').innerText(),/Are you claiming no investment expenses/);
    await radio('investmentExpenses.meetsConditions',true);
    await field('investmentExpenses.carryingCharges').fill('1.00');
    await page.key('Tab');
    assert.equal(await page.locator('[name="investmentExpenses.meetsConditions"]:checked').count(),0);
    await radio('investmentExpenses.meetsConditions','unsure');
    await blocked(/No estimate is shown/);
    await radio('investmentExpenses.meetsConditions',true);
    await fit();
    await next();
    assert.match(await page.locator('main').innerText(),/Do not include tax deducted on your slips/);
    await blocked(/Enter the amount, including 0.00 if none/);
    await type('taxInstalments','9.99');
    await field('taxInstalments').fill('0.00');
    await next();
    assert.ok(await page.locator('.scope-group').count());
    for (let i=0; await page.locator('.scope-group').count(); i++) {
      assert.ok(i<24);
      for (const no of await page.locator('.scope-group input[value=false]').all()) await no.click();
      await next();
    }
    await blocked(/Dividends for someone under 18/);
    console.log('Everyday ownership, T5007 copies and recipients, fees and instalments passed');
  } finally { await page.close(); }
}

async function slipReview() {
  const page = await open(390);
  const { field, select, radio, go, next, type, boxes, fit } = controls(page);
  const slip = field('slip-0');
  const list = async () => {
    await page.locator('summary').click();
    await page.locator('[name=listReviewed]:enabled').waitFor();
    await field('listReviewed').click();
    await next();
  };
  try {
    await go('start');
    await select('province','Saskatchewan');
    await type('birthYear','2008');
    await select('birthMonth','12');
    await radio('residentOfSaskatchewanAllYear',true);
    await radio('questions.livedOutsideSaskatchewanAtEndOf2024');
    await select('maritalStatus','single');
    for (const name of ['statusChangedIn2025','children','hasDependants']) await radio(name);
    await next();
    await field('year-t3Slips').click();
    await next();
    await next();
    await list();
    for (const [id,code] of [['t3Slips','box16'],['t5Slips','box21']]) {
      if (id === 't5Slips') {
        await page.locator('summary').click();
        await page.locator('[name=listReviewed]:enabled').waitFor();
        await field('topic-t5Slips').click();
        await field('listReviewed').click();
        await next();
      }
      const at = id + '.0.';
      assert.ok(await slip.isDisabled());
      assert.doesNotMatch(await page.locator('main').innerText(), /Joint T[35] \(box/);
      await radio(at+'joint',true);
      assert.match(await page.locator('main').innerText(), /Joint T[35] \(box/);
      await radio(at+'joint');
      assert.doesNotMatch(await page.locator('main').innerText(), /Joint T[35] \(box/);
      await type(at+(id === 't5Slips' ? 'box13' : 'box26'),'30000');
      await radio(at+'hasOtherBoxesOrCodes');
      await page.locator('details.boxes summary').click();
      assert.ok(await slip.isDisabled());
      await boxes(0);
      assert.match(await page.locator('main').innerText(),/O means original, A means amended, C means cancelled/);
      await select(at+code,'O');
      await slip.click();
      await go('add');
      assert.ok(await slip.isChecked());
      await boxes(1);
      await radio(id+'.1.joint');
      await type(id+'.1.'+(id === 't5Slips' ? 'box13' : 'box26'),'28000');
      await select(id+'.1.'+code,'A');
      await radio(id+'.1.hasOtherBoxesOrCodes');
      await field('slip-1').click();
      await next();
      const latest = field(id+'.latest');
      assert.ok(await latest.getAttribute('aria-invalid'));
      assert.equal(await page.locator('output').count(),0);
      await latest.click();
      await go('remove:0');
      await go('confirm-removal');
      assert.ok(await slip.isChecked());
      assert.ok(!await latest.isChecked());
      await latest.click();
      await select(at+code,'C');
      assert.ok(!await slip.isChecked());
      await next();
      assert.match(await page.locator('.error').innerText(), /cancelled/);
      await go('remove:0');
      await go('cancel-removal');
      assert.equal(await field(at+code).inputValue(),'C');
      await go('remove:0');
      await go('confirm-removal');
      assert.equal(await page.locator('h1').innerText(),'Your slips');
      assert.ok(!await field('topic-'+id).isChecked());
    }
    await page.locator('summary').click();
    await page.locator('[name=listReviewed]:enabled').waitFor();
    await field('topic-t5Slips').click();
    await field('listReviewed').click();
    await next();
    await boxes(0);
    await radio('t5Slips.0.joint');
    await type('t5Slips.0.box13','16000');
    await radio('t5Slips.0.hasOtherBoxesOrCodes');
    await slip.click();
    await page.locator('main[aria-busy=false]').waitFor();
    await page.reload();
    await go('start');
    assert.ok(await slip.isChecked());
    await next();
    while (await page.locator('.scope-group').count()) {
      assert.equal(await page.locator('.scope-group details').count(),0);
      for (const group of await page.locator('.scope-group').all()) {
        const single = await group.evaluate(n => !n.querySelector('button') && n.querySelector('input').name);
        if (single) await radio(single);
      }
      for (const button of await page.locator('button[data-go^="none:"]').all()) await button.click();
      await next();
    }
    await next();
    assert.equal(await page.locator('h1').innerText(),'No refund or balance owing');
    await go('back');
    await go('edit:t5Slips');
    await boxes(0);
    await type('t5Slips.0.box14','5000');
    await slip.click();
    await next();
    assert.match(await page.locator('main').innerText(),/Still to finish/);
    await next();
    const minor = 'questions.minorT5Dividends';
    for (let step = 0; !await field(minor).count(); step++) {
      assert.ok(step < 6 && await page.locator('.scope-group').count());
      for (const group of await page.locator('.scope-group').all()) {
        const single = await group.evaluate(n => !n.querySelector('button') && n.querySelector('input').name);
        if (single) await radio(single);
      }
      for (const button of await page.locator('button[data-go^="none:"]').all()) await button.click();
      await next();
    }
    assert.equal(await field(minor).count(),2);
    assert.equal(await page.locator('[name="'+minor+'"]:checked').count(),0);
    assert.equal(await page.locator('output').count(),0);
    await fit();
    while (await page.locator('.scope-group').count()) await page.goBack();
    await go('edit:pick');
    await field('suggest-t5Slips').click();
    await go('confirm-removal');
    await field('topic-t5Slips').click();
    await field('listReviewed').click();
    await next();
    await go('edit:t5Slips');
    assert.ok(!await slip.isChecked());
    assert.equal(await field('t5Slips.0.box14').inputValue(),'5000');
    console.log('Minor, ownership, closed groups, O/A/C, removal, reloading and reselection passed');
  } finally { await page.close(); }
}

// Rebuild the previous release where git history is available. Shallow
// checkouts replay the exact saved bytes captured by the same test.
async function previousFamily(current='') {
  const hash=current ? 'c20fd48b0123655e55f5e5b8e00a91773f36b74d' : '3147686d4851c13480a88dcfedc58bc78a918a9f';
  const fixture=new URL('./drafts/'+(current ? 'c20fd48b-'+current : '3147686d')+'.json',import.meta.url);
  const root=temporary();
  const path=join(root,'BrightTax.html');
  const available=spawnSync('git',['cat-file','-e',hash]).status===0;
  let context;
  try {
    if (available) {
      const files=execFileSync('git',['archive',hash,'ui','engine','data','package.json','tsconfig.json'],{maxBuffer:32_000_000});
      execFileSync('tar',['-xf','-','-C',root],{input:files});
      symlinkSync(join(process.cwd(),'node_modules'),join(root,'node_modules'),'dir');
      execFileSync(process.execPath,['ui/app/build.mjs'],{cwd:root});
      copyFileSync(join(root,'ui/app/dist/BrightTax.html'),path);
    } else copyFileSync(fileURLToPath(url),path);
    context=launch(join(root,'profile'),pathToFileURL(path).href,errors);
    const page=await context.newPage(390);
    const {field,type,go,radio,select,next,activate}=controls(page);
    if (available) {
      await go('start');
      await type('first','Example');
      await select('province','Saskatchewan');
      await type('birthYear','1988');
      await select('birthMonth','6');
      await radio('residentOfSaskatchewanAllYear',true);
      await radio('questions.livedOutsideSaskatchewanAtEndOf2024');
      await select('maritalStatus',current==='claims'?'single':'married');
      await radio('statusChangedIn2025');
      await radio('children',current!=='claims');
      await radio('hasDependants');
      if (current) {
        await next();
        await next();
        if (current==='claims') await activate(field('year-studentLoanInterest'));
        await next();
        await activate(page.locator('summary'));
        await page.locator('[name=listReviewed]:enabled').waitFor();
        await activate(field('listReviewed'));
        await next();
        if (current==='claims') await type('studentLoanInterest','123.45');
        else {
          await type('partner.netIncome','12345.67');
          for (const key of ['hasRdsp','claimPartnerAmount','caregiver']) await radio('partner.'+key);
        }
        await page.key('Tab');
      }
      await page.locator('main[aria-busy=false]').waitFor();
      const raw=await page.evaluate(()=>localStorage.getItem('brighttax.app.2025.v1'));
      if (process.env.CAPTURE_PREVIOUS==='1') writeFileSync(fixture,raw+'\n');
      assert.equal(raw,readFileSync(fixture,'utf8').trim());
      copyFileSync(fileURLToPath(url),path);
    } else await page.evaluate(raw=>localStorage.setItem('brighttax.app.2025.v1',raw),readFileSync(fixture,'utf8').trim());
    await page.reload();
    await go('start');
    if (current) {
      const family=current==='family';
      const value=await field(family?'partner.netIncome':'studentLoanInterest').inputValue();
      assert.equal(clean(value),family?'12345.67':'123.45');
      await next();
      assert.ok(await page.locator(family?'[name="dependentChildren.0.netIncome"]':'.scope-group').count());
      return console.log('Continued saved',current,'draft from c20fd48b');
    }
    assert.equal(await field('first').inputValue(),'Example');
    await next();
    await next();
    await next();
    await activate(page.locator('summary'));
    for (const id of ['partner','dependentChildren','partnerTransfers']) assert.ok(await field('topic-'+id).isChecked());
    await page.locator('[name=listReviewed]:enabled').waitFor();
    await activate(field('listReviewed'));
    await next();
    assert.equal(await page.locator('h1').innerText(),'Your partner');
    await go('skip');
    assert.equal(await field('dependentChildren.0.netIncome').count(),1);
    console.log('Previous married draft continued without changing About you',available?'from git':'from saved bytes');
  } finally {
    if (context) await context.close();
    rmSync(root,{recursive:true,force:true});
  }
}

async function device() {
  const profile = temporary();
  const saved = page => page.evaluate(() => localStorage.getItem('brighttax.app.2025.v1'));
  const label = '<b>Example</b>';
  let context = launch(profile, url, errors);
  try {
    const settled = page => page.locator('main[aria-busy="false"]').waitFor();
    const openFile = async () => {
      const page = await context.newPage();
      await controls(page, true).go('start');
      await settled(page);
      return page;
    };
    const first = await openFile();
    await controls(first).type('first', label);
    await settled(first);
    await first.reload();
    await controls(first, true).go('start');
    assert.equal(await controls(first).field('first').inputValue(), label);
    await settled(first);
    await context.close();
    context = launch(profile, url, errors);
    const page = await openFile();
    const { field, type, go, next } = controls(page);
    assert.equal(await field('first').inputValue(), label);
    assert.match(await page.locator('aside').textContent(), /<b>Example<\/b>/);
    const other = await openFile();
    // Hold the same Web Lock in a second tab. No keystroke can be saved
    // until it is released, then all the waiting edits must be written.
    const initial = await saved(page);
    const hold = tab => tab.evaluate(() => new Promise((ready, reject) => {
      navigator.locks.request('brighttax.app.2025.v1', () => new Promise(release => {
        window.releaseTestLock = release;
        ready(true);
      })).catch(reject);
    }));
    await hold(other);
    await type('last', 'Two');
    assert.equal(await saved(page), initial);
    assert.equal(await page.locator('main').getAttribute('aria-busy'), 'true');
    await other.evaluate(() => window.releaseTestLock());
    await settled(page);
    const before = await saved(page);
    assert.equal(JSON.parse(before).draft.displayNames.last, 'Two');
    await controls(other).type('last', 'Three');
    await settled(other);
    assert.match(await other.locator('[role=alert]').innerText(), /another tab/);
    assert.equal(await saved(other), before);
    await go('clear');
    await go('keep');
    assert.equal(await saved(page), before);
    // A conflict leaves live work in the background tab. Stopping
    // saving removes both backups without replacing either screen.
    await other.realFocus();
    await page.foreground();
    assert.equal(await other.evaluate(()=>document.hidden),true);
    const verifyStopped=async (tab,text)=>{
      assert.equal(await controls(tab).field('last').inputValue(),text);
      assert.equal(await controls(tab).field('save').isChecked(),false);
      assert.equal(await saved(tab),null);
      assert.equal(await tab.evaluate(()=>sessionStorage.length),0);
    };
    await other.evaluate(()=>{
      window.stopSeen=new Promise(resolve=>addEventListener('storage',event=>{
        if (event.key==='brighttax.app.2025.v1' && event.newValue===null) resolve(true);
      }));
    });
    await field('save').click();
    await other.evaluate(()=>window.stopSeen);
    await verifyStopped(page,'Two');
    await verifyStopped(other,'Three');
    assert.match(await other.locator('[role=alert]').innerText(),/another tab/);
    await field('save').click();
    await settled(page);
    const queued=await openFile();
    await hold(page);
    await field('save').click();
    await controls(queued).field('last').fill('Pending');
    await page.evaluate(()=>window.releaseTestLock());
    await settled(queued);
    await verifyStopped(page,'Two');
    await verifyStopped(queued,'Pending');
    assert.match(await queued.locator('[role=alert]').innerText(),/another tab/);
    await controls(queued).field('last').fill('Still here');
    await verifyStopped(queued,'Still here');
    await queued.close();
    await go('clear');
    await go('erase');
    await page.locator('[data-go=start]').waitFor();
    await page.goBack();
    assert.equal(await saved(page), null);
    assert.match(await page.locator('main').innerText(), /Get started/);
    // Start on empty storage. A blocked writer leaves a tab backup
    // across reload. Clearing a second return must defeat that backup.
    const waiting = await context.newPage();
    await hold(page);
    await controls(waiting).go('start');
    await controls(waiting).type('first','Example');
    await waiting.reload();
    assert.match(await waiting.locator('main').innerText(), /Resume my answers/);
    await page.evaluate(() => window.releaseTestLock());
    await go('start');
    await type('first','Second');
    await settled(page);
    await waiting.realFocus();
    await page.foreground();
    assert.equal(await waiting.evaluate(()=>document.hidden),true);
    await go('clear');
    await go('erase');
    await page.locator('[data-go=start]').waitFor();
    const empty = async (tab, revision) => {
      await tab.locator('[data-go=start]').waitFor();
      assert.match(await tab.locator('main').innerText(), /Get started/);
      assert.deepEqual(await tab.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]),
        [[['brighttax.app.2025.v1.revision',String(revision)]],[]]);
    };
    await empty(page,2);
    await empty(waiting,2); // Even before reload, the other tab has no backup.
    await waiting.reload();
    await empty(waiting,2);
    // Block normal storage notifications to exercise the writer's own
    // revision check, then the return-to-tab check without a pending write.
    await waiting.addInitScript(()=>{
      addEventListener('storage',e=>e.stopImmediatePropagation(),true);
    });
    await waiting.reload();
    await go('start');
    await settled(page);
    for (const revision of [3,4]) {
      await waiting.reload();
      await controls(waiting).go('start');
      await settled(waiting);
      await hold(page);
      await go('clear');
      await go('erase');
      await controls(waiting).type('first','Example');
      assert.match(await waiting.evaluate(()=>sessionStorage.getItem('brighttax.app.2025.v1.pending')), /Example/);
      if (revision===4) await waiting.reload();
      await page.evaluate(()=>window.releaseTestLock());
      await empty(page,revision);
      if (revision===4) {
        assert.match(await waiting.evaluate(()=>sessionStorage.getItem('brighttax.app.2025.v1.pending')), /Example/);
        await waiting.foreground();
      }
      await empty(waiting,revision);
      if (revision===3) { await go('start'); await settled(page); }
    }
    await waiting.close();
    for (const hash of ['434fa642','98924dc8']) {
      const old = readFileSync(new URL('./drafts/'+hash+'.json',import.meta.url),'utf8').trim();
      await page.evaluate(raw => localStorage.setItem('brighttax.app.2025.v1',raw),old);
      await page.reload();
      if (hash === '434fa642') {
        assert.match(await page.locator('[role=alert]').innerText(),/unreadable/);
        assert.equal(await page.locator('output,[data-line]').count(),0);
      } else {
        await go('start');
        assert.match(await page.locator('[role=alert]').innerText(),/Review Last checks/);
      }
      assert.equal(await saved(page),old);
    }
    const legacy = JSON.stringify({
      version: 2, draft: { version: 1, values: { 't4Slips.0.box14': '$12,345.67', 't4Slips.1.box14': '789.12',
        'questions.employmentIncomeNotOnT4': 'false', 'questions.gstHstRebate': 'false' },
        counts: { t4Slips: 2 }, parts: {}, selected: ['t4Slips'], finished: {}, ticks: {}, subjects: {}, displayNames: {} },
      slips: ['', ''], chosen: ['t4Slips'], place: 't4Slips', part: 0, province: 'Saskatchewan', children: '', list: '', checked: '',
    });
    await page.evaluate(raw => localStorage.setItem('brighttax.app.2025.v1', raw), legacy);
    await page.reload();
    await go('start');
    assert.equal(await saved(page), legacy);
    assert.match(await page.locator('[role=alert]').innerText(), /Your entries are here. Review Last checks again before getting an estimate./);
    await page.locator('summary').click();
    await page.locator('[name=listReviewed]:enabled').waitFor();
    await field('listReviewed').click();
    await next();
    await settled(page);
    const upgraded = JSON.parse(await saved(page));
    assert.equal(upgraded.version, 5);
    assert.equal(upgraded.draft.values['questions.employmentIncomeNotOnT4'], 'false');
    assert.equal(upgraded.draft.values['questions.gstHstRebate'], undefined);
    await page.reload();
    await go('start');
    assert.equal(await field('t4Slips.0.box14').inputValue(), '$12,345.67');
    assert.equal(await field('t4Slips.1.box14').inputValue(), '789.12');
    assert.equal(await field('slip-0').isChecked(), false);
    await settled(page);
    const unreleased = JSON.stringify({ ...upgraded, version: 3 });
    await page.evaluate(raw => localStorage.setItem('brighttax.app.2025.v1', raw), unreleased);
    await page.reload();
    assert.match(await page.locator('[role=alert]').innerText(), /unreadable/);
    assert.equal(await saved(page), unreleased);
    await page.evaluate(() => localStorage.setItem('brighttax.app.2025.v1', 'damaged'));
    await page.reload();
    assert.match(await page.locator('[role=alert]').innerText(), /unreadable/);
    assert.equal(await saved(page), 'damaged');
    await go('clear');
    await go('erase');
    await page.locator('[data-go=start]').waitFor();
    await page.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
    await page.reload();
    assert.match(await page.locator('[role=alert]').innerText(), /Keep just one copy open/);
    await page.addInitScript(() => { Storage.prototype.setItem = () => { throw Error(); }; });
    await page.reload();
    await go('start');
    await settled(page);
    await type('first', 'Example');
    await settled(page);
    assert.match(await page.locator('[role=alert]').innerText(), /could not be saved/);
    assert.equal(await field('first').inputValue(), 'Example');
    assert.equal(await saved(page), null);
    console.log('Reload, reopen, two tabs, clear, broken copy and blocked saving passed');
  } finally {
    await context.close();
    rmSync(profile, { recursive: true, force: true });
  }
}

async function corrections() {
  const page = await open(390);
  try {
    const { field, radio, go, next, type, fit } = controls(page);
    await go('start');
    await field('province').selectOption('Saskatchewan');
    await type('birthYear', '1992');
    await field('birthMonth').selectOption('3');
    await radio('residentOfSaskatchewanAllYear', true);
    await radio('questions.livedOutsideSaskatchewanAtEndOf2024');
    await field('maritalStatus').selectOption('married');
    for (const key of ['statusChangedIn2025', 'children', 'hasDependants']) await radio(key);
    const invalid = async name => {
      await next();
      const input = page.locator(':focus');
      assert.equal(await input.getAttribute('name'), name);
      assert.ok(await input.getAttribute('aria-describedby'));
      assert.equal(await page.locator('output').count(), 0);
    };
    await radio('statusChangedIn2025',true);
    await invalid('statusChangedIn2025');
    await radio('statusChangedIn2025');
    await field('maritalStatus').selectOption('single');
    await next();
    await field('year-t4Slips').click();
    await next();
    await next();
    await page.locator('summary').click();
    await page.locator('[name=listReviewed]:enabled').waitFor();
    assert.match(await page.locator('#list').innerText(), /Tips and occasional pay missing from your T4/);
    assert.match(await page.locator('#list').innerText(), /T3 box 38 or T5013 box 209/);
    const search = page.locator('input[type=search]');
    await search.fill('moving');
    await field('topic-movingExpenses').click();
    assert.ok(await field('listReviewed').isDisabled());
    await search.fill('');
    assert.equal(await search.inputValue(), '');
    await page.locator('[name=listReviewed]:enabled').waitFor();
    await field('listReviewed').click();
    await invalid('topic-movingExpenses');
    await field('topic-movingExpenses').click();
    assert.ok(!await field('listReviewed').isChecked());
    await field('listReviewed').click();
    await next();
    await go('skip');
    await radio('questions.employmentIncomeNotOnT4');
    for (let step = 0; await page.locator('.scope-group').count(); step++) {
      assert.ok(step < 32, 'Last checks did not advance');
      if (await field('questions.foreignPropertyReporting').count()) await radio('questions.foreignPropertyReporting');
      for (const button of await page.locator('button[data-go^="none:"]').all()) await button.click();
      await next();
    }
    assert.match(await page.locator('main').innerText(), /Still to finish/);
    await next();
    assert.equal(await page.locator(':focus').getAttribute('name'), 't4Slips.0.box10');
    await field('t4Slips.0.box10').selectOption('SK');
    await type('t4Slips.0.box29', '14');
    await invalid('t4Slips.0.box29');
    await field('t4Slips.0.box29').fill('');
    await type('t4Slips.0.box14', '1,23');
    await radio('t4Slips.0.hasOtherBoxesOrCodes', true);
    await invalid('t4Slips.0.box14');
    assert.equal(await field('t4Slips.0.box14').inputValue(), '1,23');
    await field('t4Slips.0.box14').fill('$1,234.50');
    await invalid('t4Slips.0.hasOtherBoxesOrCodes');
    await go('add');
    await go('remove:1');
    await go('cancel-removal');
    assert.equal(await field('t4Slips.1.box14').count(), 1);
    await go('remove:1');
    await go('confirm-removal');
    assert.equal(await field('t4Slips.1.box14').count(), 0);
    await go('back');
    await go('edit:pick');
    await field('suggest-t4Slips').click();
    await go('confirm-removal');
    await field('topic-t4Slips').click();
    await field('listReviewed').click();
    await next();
    await go('edit:t4Slips');
    assert.equal(await field('t4Slips.0.box14').inputValue(), '$1,234.50');
    await radio('t4Slips.0.hasOtherBoxesOrCodes');
    // Reproduce the reviewer's invented return with $1,300 of premiums.
    await field('t4Slips.0.box14').fill('18000.00');
    for (const [box, amount] of Object.entries({ 16: '862.75', 18: '295.20', 22: '540.12', 24: '18000.00', 26: '18000.00' }))
      await type('t4Slips.0.box' + box, amount);
    await controls(page).boxes(0);
    await type('t4Slips.0.box85', '1300');
    await field('slip-0').click();
    await invalid('t4Slips.0.claim85');
    await radio('t4Slips.0.claim85', true);
    await invalid('t4Slips.0.claim85');
    await radio('t4Slips.0.claim85');
    await field('slip-0').click();
    await next();
    await next();
    // The T4 list and wages changed after Last checks.
    assert.equal(await page.locator('[name="questions.employmentIncomeNotOnT4"]:checked').count(),0);
    for (let i=0;await page.locator('.scope-group').count();i++) {
      assert.ok(i<8);
      for (const answer of await page.locator('.scope-group input[value=false]').all())
        if (!await answer.isChecked()) await answer.click();
      await next();
    }
    await next();
    assert.match(await page.locator('main').innerText(), /refundable medical expense supplement on line 45200/);
    assert.equal(await page.locator('h1').innerText(), 'Estimated refund');
    assert.equal(await page.locator('output').innerText(), '$540.12');
    await fit();
    console.log('Unsupported topics, confirmation, skip, errors, focus and unknown codes passed');
  } finally { await page.close(); }
}

try {
  const cases = [
    ...['app-everyday/0','ei-social-benefits/06','interest/02','dividends/01','dividends/03','dividends/06',
      'dividends/07','dividends/08','dividends/09','dividends/21','investment-expenses/01','investment-expenses/02',
      'investment-expenses/03','investment-expenses/04','investment-expenses/06','volunteer-educator-instalments/09',
      'volunteer-educator-instalments/10','no-t4/07','combined/08','joint-investments/03'].flatMap(prefix => {
      const [dir,start] = prefix.split('/');
      const files = readdirSync('tests/returns/'+dir).filter(f=>f.startsWith(start) && f.endsWith('.json'));
      assert.ok(files.length,prefix);
      return files.sort().map(f=>dir+'/'+f.slice(0,-5));
    }).map((file,i)=>[file,[390,768,1280][i%3]]),
    ...pensionCases,
    ['foreign-pension/03-us-social-security-split',390],['pension-split/06-receiver-age-68-own-pension',768],
    ['spousal-plan/03-senior-both-parts',390],['spousal-plan/04-rrif-contributor',768],
    ['partner/04-age-66-low-income-partner',390],['partner-transfers/04-credits-partly-used',1280],
    ['partner-transfers/06-federal-only-after-offset',768],
    ['app-family/03-separated-eligible-dependant',390,false,'replacement'],
    ['app-family/01-common-law-two-children',390,false,'children'],
    ['app-family/01-common-law-two-children',768,false,'children-reverse'],
    ['partner/05-medical-supplement',390,false,'medical'],
    ['partner/05-medical-supplement',1280,false,'medical-reverse'],
    ['app-family/01-common-law-two-children',390],['app-family/02-married-partner-amount',768],
    ['app-family/03-separated-eligible-dependant',390],['app-family/04-married-child-amount-transfer',1280],
    ['app-family/05-married-age-pension-transfer',390],
    ['partner/01-zero-partner-income',390],['partner/02-cent-below-basic',768],['partner/03-higher-income-no-claim',1280],
    ['partner/05-medical-supplement',390],['partner/07-married-in-2025',768],['partner/08-widowed-before-2025',390],
    ['children/02-three-children',390],['children/03-child-with-income',768],['children/05-married-lower-income',1280],
    ['children/07-widowed-reduced-basic',390],['infirm-adults/02-zero-spouse-amount',390],
    ['benefits/02-single-parent-child-turns-six',768],['benefits/03-couple-three-children',1280],
    ['benefits/04-couple-child-disability-benefit',390],['benefits/05-one-child-shared-custody',390],
    ['benefits/06-high-income-couple-zero',768],['partner-transfers/01-age-and-pension',390],['partner-transfers/03-current-tuition-limit',768],
    ['app-claims/01-employee-claims',390], ['app-claims/02-t5-turning-nineteen',768],
    ['donations/01-all-entries-complete',390], ['no-t4/04-interest-donations',768],
    ['medical/05-supplement-at-max',1280], ['medical/07-reduced-and-donations',390],
    ['students/01-complete',390], ['students/09-transfer-at-cap',768], ['students/12-training-fees-limit',1280],
    ['students/15-unused-first',768], ['no-t4/05-interest-tuition',390],
    ['01-no-tax', 390], ['04-middle', 768], ['07-multiple-overpaid', 1280],
    ['08-cpp-short', 768], ['10-ei-under-2000', 1280], ['11-ei-one-dollar', 390],
    ['03-federal-boundary', 390, true],
    ['app-slips/01-mixed', 390], ['app-slips/02-t4e-only', 768], ['app-slips/03-t5-t3-only', 1280],
    ['12-rrsp-limit', 390], ['14-rrsp-partial', 768], ['no-t4/01-no-income', 390],
    ['no-t4/02-interest-under-basic', 390], ['foreign-income/02-saskatchewan-credit', 768],
    ['t3-slips/01-ordinary-fund', 1280], ['t3-slips/02-three-t3-and-t5', 390],
    ['ei-social-benefits/01-zero-rate', 768], ['ei-social-benefits/02-maternity-parental', 390],
  ];
  // Bound simultaneous Chrome contexts and keep all workers busy.
  const jobs = [() => pensionReview(open,controls), device, corrections, slipReview, everydayReview, previousFamily, () => previousFamily('family'), () => previousFamily('claims'), ...cases.map(args => () => run(...args))];
  const results = [];
  await Promise.all(Array.from({length: 7}, async () => {
    while (jobs.length) results.push(...await Promise.allSettled([jobs.shift()()]));
  }));
  assert.deepEqual(errors, []);
  for (const result of results) if (result.status === 'rejected') { console.error(result.reason); process.exitCode = 1; }
} finally { await browser.close(); rmSync(folder, { recursive: true, force: true }); }
