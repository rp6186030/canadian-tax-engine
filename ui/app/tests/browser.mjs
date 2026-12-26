// Run after npm run app:build. Use an existing Playwright install and isolated
// browser profiles. All tax entries come from typing and clicking controls.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const cache = join(homedir(), '.npm', '_npx');
const cached = existsSync(cache) && readdirSync(cache).map(dir => join(cache, dir, 'node_modules/playwright')).find(p => existsSync(p));
const { chromium } = require(process.env.PLAYWRIGHT_PATH || cached || 'playwright');
const url = new URL('../dist/BrightTax.html', import.meta.url).href;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
const read = file => JSON.parse(readFileSync('tests/returns/' + file + '.json', 'utf8'));
const clean = text => text.replace(/[$,]/g, '');

async function open(width) {
  const page = await browser.newPage({ viewport: { width, height: 880 } });
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (r.url() !== url) errors.push(r.url()); });
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto(url);
  return page;
}

function controls(page, keyboard = false) {
  const tabTo = async target => {
    for (let i = 0; i < 180; i++) {
      const state = await target.evaluate(n => n === document.activeElement ? 'here' :
        n.type === 'radio' && n.name === document.activeElement?.name ? 'group' : 'tab');
      if (state === 'here') return;
      await page.keyboard.press(state === 'group' ? 'ArrowRight' : 'Tab');
    }
    throw Error('Tab could not reach ' + target);
  };
  const activate = async target => {
    if (!keyboard) return target.click();
    await tabTo(target);
    await page.keyboard.press('Space');
  };
  const field = name => page.locator('[name="' + name + '"]');
  const radio = (name, yes = false) => activate(page.locator('[name="' + name + '"][value="' + yes + '"]'));
  const go = action => activate(page.locator('[data-go="' + action + '"]').first());
  const next = () => go('next');
  const type = async (name, text) => {
    if (keyboard) await tabTo(field(name));
    else await field(name).click();
    await field(name).pressSequentially(String(text));
  };
  const fit = async () => {
    if (keyboard) await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('body, body *:not(svg, svg *)'));
      const sizes = nodes.map(n => parseFloat(getComputedStyle(n).fontSize));
      nodes.forEach((n, i) => { n.style.fontSize = sizes[i] * 2 + 'px'; });
    });
    for (const a of await page.locator('a[href]').all()) {
      assert.match(await a.getAttribute('href'), /^https:\/\/(www\.)?(canada|saskatchewan)\.ca\//);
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
    const option = await field(name).locator('option[value="' + value + '"]').innerText();
    await tabTo(field(name));
    await page.keyboard.type(option);
    assert.equal(await field(name).inputValue(), value);
  };
  return { field, radio, go, next, type, fit, select, activate };
}

async function run(file, width, stop = false) {
  const page = await open(width);
  const keyboard = file === '01-no-tax';
  const { field, radio, go, next, type, fit, select, activate } = controls(page, keyboard);
  const { input, lines } = read(file);
  try {
    await fit();
    await go('start');
    await select('province', 'Saskatchewan');
    await type('birthYear', input.birthYear);
    await select('birthMonth', String(input.birthMonth));
    await radio('residentOfSaskatchewanAllYear', true);
    await radio('questions.livedOutsideSaskatchewanAtEndOf2024');
    await select('maritalStatus', 'single');
    for (const key of ['statusChangedIn2025', 'children', 'hasDependants']) await radio(key);
    await fit();
    await next();
    await activate(field('year-t4Slips'));
    await fit();
    await next();
    await fit();
    await next();
    assert.ok(await field('listReviewed').isDisabled());
    await activate(page.locator('summary').first());
    await page.locator('[name=listReviewed]:enabled').waitFor();
    await fit();
    await activate(field('listReviewed'));
    await next();
    for (const [i, slip] of input.t4Slips.entries()) {
      if (i) await go('add');
      const at = 't4Slips.' + i + '.';
      for (const [key, value] of Object.entries(slip)) {
        if (key === 'box10') await select(at + key, stop ? 'QC' : value);
        else if (key === 'box28') {
          for (const [kind, checked] of Object.entries(value)) if (checked) await activate(field(at + key + '.' + kind));
        } else if (key === 'hasOtherBoxesOrCodes') assert.equal(value, false);
        else if (value !== null) await type(at + key, value);
      }
      await radio(at + 'hasOtherBoxesOrCodes');
      await activate(field('slip-' + i));
    }
    await fit();
    await next();
    await radio('questions.employmentIncomeNotOnT4');
    while (await page.locator('.scope-group').count()) {
      await fit();
      if (await field('questions.foreignPropertyReporting').count()) await radio('questions.foreignPropertyReporting');
      for (const button of await page.locator('button[data-go^="none:"]').all()) await activate(button);
      await next();
    }
    assert.match(await page.locator('h1').innerText(), /Review/);
    await fit();
    await next();
    await fit();
    if (stop) {
      assert.match(await page.locator('main').innerText(), /Employment in Quebec/);
      assert.equal(await page.locator('output, [data-line]').count(), 0);
      await page.getByText('Check my entry').first().click();
      assert.equal(await page.locator(':focus').getAttribute('name'), 't4Slips.0.box10');
      console.log(file, 'with Quebec employment stopped without an amount');
      return;
    }
    const outcome = lines.find(l => l.form === 'T1' && l.line === '167').amount;
    const heading = outcome === '0.00' ? 'No refund or balance owing' : outcome.startsWith('-') ? 'Estimated refund' : 'Estimated balance owing';
    assert.equal(await page.locator('h1').innerText(), heading);
    if (outcome !== '0.00') assert.equal(clean(await page.locator('output').innerText()), outcome.replace('-', ''));
    assert.equal(await page.locator('.result-list li').first().evaluate(n => getComputedStyle(n, '::before').content), '"•"');
    assert.match(await page.locator('main').innerText(), /the former GST\/HST credit/);
    const summaries = await page.locator('.workings .form > summary').allTextContents();
    assert.ok(summaries.every(text => text.includes(' · ')));
    assert.ok(summaries.includes('Schedule 8 · CPP contributions'));
    const actual = await page.locator('.workings [data-line]').evaluateAll(rows => rows.map(row =>
      [row.dataset.form, row.dataset.part, row.dataset.line, row.querySelector('strong').textContent.replace(/[$,]/g, '')]));
    // Same convention as tests/returns/engine.test.ts. The handwritten
    // worksheets omit unused zeros, and ratio rows are not money or counts.
    const expected = lines.filter(l => !l.ratio).map(l => [l.form, l.part ?? '', l.line, String(l.amount ?? l.count)]);
    const keyed = rows => new Map(rows.map(([form, part, line, value]) => [JSON.stringify([form, part, line]), value]));
    const onPage = keyed(actual), onPaper = keyed(expected);
    assert.equal(onPage.size, actual.length);
    let shared = 0;
    for (const key of new Set([...onPage.keys(), ...onPaper.keys()])) {
      if (onPage.has(key) && onPaper.has(key)) shared++;
      assert.equal(onPage.get(key) ?? '0.00', onPaper.get(key) ?? '0.00', file + ' ' + key);
    }
    assert.ok(shared > 130);
    await next();
    await fit();
    assert.equal(await page.locator('h1').innerText(), 'What to do next');
    await page.goBack();
    assert.equal(await page.locator('h1').innerText(), heading);
    await page.goBack();
    await go('edit:t4Slips');
    if (keyboard) await page.keyboard.press('End');
    await type('t4Slips.0.box14', '0');
    assert.equal(await field('slip-0').isChecked(), false);
    await page.goBack();
    assert.match(await page.locator('main').innerText(), /Still to finish/);
    assert.equal(await page.locator('output').count(), 0);
    console.log(file, width, heading, outcome, shared, 'shared lines');
  } catch (error) {
    console.error(file, (await page.locator('main').innerText()).slice(-540));
    throw error;
  } finally { await page.close(); }
}

async function device() {
  const profile = mkdtempSync(join(tmpdir(), 'brighttax-'));
  const launch = () => chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true });
  const saved = page => page.evaluate(() => localStorage.getItem('brighttax.app.2025.v1'));
  const label = '<b>Example</b>';
  let context = await launch();
  try {
    const openFile = async () => {
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      await page.goto(url);
      await controls(page).go('start');
      return page;
    };
    const first = await openFile();
    await controls(first).type('first', label);
    const settled = page => page.locator('main[aria-busy="false"]').waitFor();
    await settled(first);
    await first.reload();
    await controls(first).go('start');
    assert.equal(await controls(first).field('first').inputValue(), label);
    await settled(first);
    await context.close();
    context = await launch();
    const page = await openFile();
    const { field, type, go } = controls(page);
    assert.equal(await field('first').inputValue(), label);
    assert.match(await page.locator('aside').textContent(), /<b>Example<\/b>/);
    const other = await openFile();
    await type('last', 'Two');
    await settled(page);
    const before = await saved(page);
    await controls(other).type('last', 'Three');
    await settled(other);
    assert.match(await other.locator('[role=alert]').first().innerText(), /another tab/);
    assert.equal(await saved(other), before);
    await go('clear');
    await go('keep');
    assert.equal(await saved(page), before);
    await go('clear');
    await go('erase');
    await page.getByText('Get started', { exact: false }).waitFor();
    await page.goBack();
    assert.equal(await saved(page), null);
    assert.match(await page.locator('main').innerText(), /Get started/);
    await page.evaluate(() => localStorage.setItem('brighttax.app.2025.v1', 'damaged'));
    await page.reload();
    assert.match(await page.locator('[role=alert]').innerText(), /unreadable/);
    assert.equal(await saved(page), 'damaged');
    await go('clear');
    await go('erase');
    await page.getByText('Get started', { exact: false }).waitFor();
    await page.addInitScript(() => { Storage.prototype.setItem = () => { throw Error(); }; });
    await page.reload();
    await go('start');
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
    await type('birthYear', '1980');
    await field('birthMonth').selectOption('1');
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
    await invalid('maritalStatus');
    await field('maritalStatus').selectOption('single');
    await next();
    await field('year-t4Slips').check();
    await next();
    await next();
    await page.locator('summary').first().click();
    const search = page.locator('input[type=search]');
    await search.fill('rrsp');
    await field('topic-rrsp').check();
    assert.ok(await field('listReviewed').isDisabled());
    await search.fill('');
    await field('listReviewed').check();
    await invalid('topic-rrsp');
    await field('topic-rrsp').uncheck();
    assert.ok(!await field('listReviewed').isChecked());
    await field('listReviewed').check();
    await next();
    await go('skip');
    await radio('questions.employmentIncomeNotOnT4');
    while (await page.locator('.scope-group').count()) {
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
    await go('remove');
    await go('cancel-removal');
    assert.equal(await field('t4Slips.1.box14').count(), 1);
    await go('remove');
    await go('confirm-removal');
    assert.equal(await field('t4Slips.1.box14').count(), 0);
    await go('back');
    await go('edit:pick');
    await field('suggest-t4Slips').click();
    await go('confirm-removal');
    await field('topic-t4Slips').check();
    await field('listReviewed').check();
    await next();
    await go('edit:t4Slips');
    assert.equal(await field('t4Slips.0.box14').inputValue(), '$1,234.50');
    await radio('t4Slips.0.hasOtherBoxesOrCodes');
    await page.getByText('More · boxes and codes').click();
    await type('t4Slips.0.box85', '1300');
    await field('slip-0').check();
    await invalid('t4Slips.0.claim85');
    await radio('t4Slips.0.claim85', true);
    await invalid('t4Slips.0.claim85');
    await radio('t4Slips.0.claim85');
    await field('slip-0').check();
    await next();
    await next();
    assert.match(await page.locator('main').innerText(), /refundable medical expense supplement on line 45200/);
    await fit();
    console.log('Unsupported topics, confirmation, skip, errors, focus and unknown codes passed');
  } finally { await page.close(); }
}

try {
  const cases = [
    ['01-no-tax', 390], ['04-middle', 768], ['07-multiple-overpaid', 1280],
    ['08-cpp-short', 768], ['10-ei-under-2000', 1280], ['11-ei-one-dollar', 390],
    ['03-federal-boundary', 390, true],
  ];
  const results = await Promise.allSettled([...cases.map(args => run(...args)), device(), corrections()]);
  assert.deepEqual(errors, []);
  for (const result of results) if (result.status === 'rejected') { console.error(result.reason); process.exitCode = 1; }
} finally { await browser.close(); }
