import assert from 'node:assert/strict';

export async function start(page,controls,topics) {
  const {field,go,radio,select,type,next}=controls(page);
  await go('start');
  await select('province','Saskatchewan');
  await type('birthYear','1988');
  await select('birthMonth','4');
  await radio('residentOfSaskatchewanAllYear',true);
  await radio('questions.livedOutsideSaskatchewanAtEndOf2024');
  await select('maritalStatus','single');
  for (const name of ['statusChangedIn2025','children','hasDependants']) await radio(name);
  await next();
  await next();
  await next();
  await page.locator('summary').click();
  await page.locator('[name=listReviewed]:enabled').waitFor();
  for(const topic of topics) await field('topic-'+topic).click();
  await field('listReviewed').click();
  await next();
}

export async function last(page,next) {
  assert.ok(await page.locator('.scope-group').count(),(await page.locator('main').innerText()).slice(-400));
  for(let i=0;await page.locator('.scope-group').count();i++) {
    assert.ok(i<30);
    for (const no of await page.locator('.scope-group input[value=false]').all()) await no.click();
    await next();
  }
}

export async function salesReview(open,controls) {
  const page=await open(390);
  const {field,go,radio,select,type,next,fit}=controls(page);
  const at=i=>'capitalGains.dispositions.'+i+'.';
  try {
    await start(page,controls,['capitalGains']);
    const started=Date.now();
    for(let i=0;i<30;i++) {
      if(i) await go('add-sale');
      const key=at(i);
      await select(key+'type','shares');
      await select(key+'record',i===2?'slip':i===1?'broker':'own');
      if(i===2) {
        await select(key+'report','A');
        await select(key+'owner','2');
      }
      await radio(key+'joint',i===2);
      await type(key+'proceeds',i===2 ? '90.50' : i===1 ? '100' : String(100+i));
      await type(key+'adjustedCostBase','90');
      await type(key+'outlaysAndExpenses','1');
      await page.key('Tab');
      if(i===2 || i===29) await fit();
    }
    const elapsed=Date.now()-started;
    assert.equal(await page.locator('details[open] select[name$=".type"]').count(),1);
    await field('capitalGains.separate').click();
    await field('capitalGains.checked').click();
    assert.equal(await page.locator('#loss-check[hidden]').count(),0);
    await radio('capitalGains.superficial',true);
    await radio('jointInvestmentConditions',true);
    await radio('capitalGains.meetsConditions',true);
    await next();
    assert.match(await page.locator('main').innerText(),/cannot include a superficial loss/);
    const unchanged=()=>page.locator('[name^="capitalGains.dispositions."]').evaluateAll(nodes=>nodes
      .filter(n=>!n.name.startsWith('capitalGains.dispositions.2.')).map(n=>[n.name,n.value,n.checked]));
    const before=await unchanged();
    await page.locator('#sale-2 > summary').click();
    assert.match(await page.locator('main').innerText(),/Your proceeds are less than your adjusted cost plus selling costs/);
    assert.match(await page.locator('main').innerText(),/box 21 may show only the cash portion/);
    await field(at(2)+'proceeds').fill('103.50');
    await page.key('Tab');
    assert.equal(await field(at(2)+'proceeds').inputValue(),'103.50');
    assert.deepEqual(await unchanged(),before);
    assert.ok(await field('capitalGains.separate').isChecked()); // Still the same pair, rows 1 and 2.
    assert.ok(!await field('capitalGains.checked').isChecked());
    await field('capitalGains.checked').click();
    assert.ok(await field('capitalGains.superficial').evaluateAll(nodes=>nodes.every(n=>!n.getClientRects().length)));
    await radio('jointInvestmentConditions',true);
    await radio('capitalGains.meetsConditions',true);
    await fit();
    await next();
    await last(page,next);
    await page.reload();
    await go('start');
    await fit();
    await next();
    // 100 through 129 total 3,435. Trade 2 is 1 lower and trade 3 is 1.50 higher.
    // Schedule 3 row 4 deducts 30 × 91. Line 19900 halves 705.50.
    assert.equal(await page.locator('[data-form="T1"][data-line="12700"] strong').textContent(),'$352.75');
    console.log('30 sales at 390px, '+elapsed+' ms entering rows, sale 3 edit, duplicate review and loss stop passed');
  } finally { await page.close(); }
}

export async function landReview(open,controls) {
  const page=await open(390);
  const {field,go,radio,select,type,next,fit}=controls(page);
  try {
    await start(page,controls,['homeSales']);
    await select('homeSales.0.type','other');
    await next();
    assert.match(await page.locator('main').innerText(),/only vacant personal or investment land/);
    for(const i of [0,1]) {
      if (i) await go('add-sale');
      const at='homeSales.'+i+'.';
      await select(at+'type',i?'personalLand':'investmentLand');
      await type(at+'yearAcquired','2015');
      await type(at+'proceeds',i?'2100':'6000');
      await type(at+'adjustedCostBase',i?'500':'4500');
      await type(at+'outlaysAndExpenses','100');
      await radio(at+'meetsConditions',true);
      await fit();
    }
    await next();
    await last(page,next);
    await next();
    // Row 5 is 6,000 less 4,500 and 100. Row 9 is 2,100 less the 1,000 floor and 100.
    for(const [line,value] of [['13800','$1,400.00'],['15800','$1,000.00'],['12700','$1,200.00']])
      assert.equal(await page.locator('[data-line="'+line+'"] strong').textContent(),value);
    console.log('Vacant investment and personal land, home stop and personal floor passed');
  } finally { await page.close(); }
}

export async function priorLossReview(open,controls) {
  const page=await open(390);
  const {field,radio,select,type,next,fit}=controls(page);
  try {
    await start(page,controls,['capitalGains','netCapitalLosses']);
    const at='capitalGains.dispositions.0.';
    await select(at+'type','crypto');
    await select(at+'record','own');
    await radio(at+'joint');
    assert.match(await page.locator('main').innerText(),/time of the swap/);
    await type(at+'proceeds','1410');
    await type(at+'adjustedCostBase','800');
    await type(at+'outlaysAndExpenses','10');
    await field('capitalGains.checked').click();
    await radio('capitalGains.meetsConditions',true);
    await next();
    await last(page,next);
    await fit();
    // Row 7 is 600. Row 23 halves once. Use 300 from December 1987 (500), leaving 1999 (200) unused.
    assert.match(await page.locator('main').innerText(),/12700 · \$300.00/);
    await type('netCapitalLosses.available','700');
    await type('netCapitalLosses.claimed','300');
    await radio('netCapitalLosses.meetsConditions',true);
    await next();
    await next();
    assert.equal(await page.locator('[data-form="T1"][data-line="25300"] strong').textContent(),'$300.00');
    console.log('Crypto sale, available line 12700 and partial line 25300 claim passed');
  } finally { await page.close(); }
}
