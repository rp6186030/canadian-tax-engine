// Run after npm run app:build. Use an existing Playwright install and isolated
// browser profiles. All tax entries come from typing and clicking controls.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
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

function controls(page) {
  const field = name => page.locator('[name="' + name + '"]');
  const radio = (name, yes = false) => page.locator('[name="' + name + '"][value="' + yes + '"]').check();
  const go = action => page.locator('[data-go="' + action + '"]').first().click();
  const next = () => go('next');
  const type = async (name, text) => {
    await field(name).click();
    await field(name).pressSequentially(String(text));
  };
  const fit = async () => {
    const { width, scroll, title } = await page.evaluate(() =>
      ({ width: innerWidth, scroll: document.documentElement.scrollWidth, title: document.title }));
    assert.ok(scroll <= width, title + ' overflow at ' + width + 'px');
  };
  return { field, radio, go, next, type, fit };
}

async function run(file, width, stop = false) {
  const page = await open(width);
  const { field, radio, go, next, type, fit } = controls(page);
  const { input, lines } = read(file);
  try {
    await fit();
    await go('start');
    await field('province').selectOption('Saskatchewan');
    await type('birthYear', input.birthYear);
    await field('birthMonth').selectOption(String(input.birthMonth));
    await radio('residentOfSaskatchewanAllYear', true);
    await radio('questions.livedOutsideSaskatchewanAtEndOf2024');
    await field('maritalStatus').selectOption('single');
    for (const key of ['statusChangedIn2025', 'children', 'hasDependants']) await radio(key);
    await fit();
    await next();
    await field('year-t4Slips').check();
    await fit();
    await next();
    await fit();
    await next();
    assert.ok(await field('listReviewed').isDisabled());
    await page.locator('summary').first().click();
    await fit();
    await field('listReviewed').check();
    await next();
    for (const [i, slip] of input.t4Slips.entries()) {
      if (i) await go('add');
      const at = 't4Slips.' + i + '.';
      for (const [key, value] of Object.entries(slip)) {
        if (key === 'box10') await field(at + key).selectOption(stop ? 'QC' : value);
        else if (key === 'box28') {
          for (const [kind, checked] of Object.entries(value)) if (checked) await field(at + key + '.' + kind).check();
        } else if (key === 'hasOtherBoxesOrCodes') assert.equal(value, false);
        else if (value !== null) await type(at + key, value);
      }
      await radio(at + 'hasOtherBoxesOrCodes');
      await field('slip-' + i).check();
    }
    await fit();
    await next();
    await radio('questions.employmentIncomeNotOnT4');
    while (await page.locator('.scope-group').count()) {
      await fit();
      for (const button of await page.locator('button[data-go^="none:"]').all()) await button.click();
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
    console.log(file, width, heading, outcome, shared, 'shared lines');
  } catch (error) {
    console.error(file, (await page.locator('main').innerText()).slice(-540));
    throw error;
  } finally { await page.close(); }
}

try {
  const cases = [
    ['01-no-tax', 390], ['04-middle', 768], ['07-multiple-overpaid', 1280],
    ['08-cpp-short', 768], ['10-ei-under-2000', 1280], ['11-ei-one-dollar', 390],
    ['03-federal-boundary', 390, true],
  ];
  const results = await Promise.allSettled(cases.map(args => run(...args)));
  assert.deepEqual(errors, []);
  for (const result of results) if (result.status === 'rejected') throw result.reason;
} finally { await browser.close(); }
