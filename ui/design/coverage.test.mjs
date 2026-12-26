import { createContext, runInContext } from 'node:vm';
import { noScreenYet } from './catalog.mjs';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

process.chdir(import.meta.dirname);
process.chdir('../..');

test('every engine section and question is mapped and current', () => {
  execFileSync(process.execPath, ['ui/design/generate.mjs', '--check'], { stdio: 'inherit' });
  const map = readFileSync('ui/design/README.md', 'utf8');
  const snapshot = readFileSync('ui/design/preview.js', 'utf8');
  const { fields, prompts, checks } = JSON.parse(
    snapshot.slice(snapshot.indexOf('{'), snapshot.lastIndexOf('}') + 1),
  );
  for (const key of [
    ...Object.keys(fields).filter((key) => key !== 'questions'),
    ...Object.keys(checks).map((key) => 'questions.' + key),
    ...Object.values(prompts).flatMap(Object.keys),
  ]) {
    assert(map.includes('| `' + key + '` | '), 'Missing ' + key);
  }
});

// Run the same local renderers that index.html uses, without a browser dependency.
test('every leaf in the four conditional sections has a labelled control and a table row', () => {
  const run = renderContext();
  const map = readFileSync('ui/design/README.md', 'utf8');
  run(`
    selected=new Set([...Object.keys(claimScreens),'t4Slips','t4aSlips']);
    values={
      'farming.agriPrograms':'false','farming.method':'cash','t4aSlips.0.box048':'100',
      'northernResidents.qualifies':'true','t4Slips.0.box31':'1',
      'fhsa.openedFirstIn2025':'false',hasWithdrawals:'true',
      'fhsa.withdrawals.firstQualifyingIn2024':'true','fhsa.withdrawals.priorTaxableWithdrawal':'true'
    };
    counts={'northernResidents.travellers':1,'fhsa.withdrawals.slips':1};
  `);
  for (const id of ['farming', 'northernResidents', 'fhsa', 'disabilitySupports']) {
    assert(run('picker()').includes('id="' + id + '"'));
    const html = run('page="' + id + '";entry()');
    const alternate = id === 'farming' ? run("values['farming.method']='accrual';entry()") : '';
    function verify(type, path) {
      if (path === 'farming.t4aReportedEarlier') {
        assert(alternate.includes('name="' + path + '"'));
        return;
      }
      if (typeof type === 'object' && !Array.isArray(type)) {
        for (const [key, v] of Object.entries(type)) verify(v, path + '.' + (key === 'repeat' ? '0' : key));
        return;
      }
      if (html.includes('data-confirm="' + path + '"')) {
        assert(html.includes('data-answer="' + path + '"'));
      } else {
        assert(html.includes('name="' + path + '"'), path);
        assert(html.includes('for="' + path + '"') || html.includes('id="' + path + 'true"'), path);
      }
      assert(map.includes('| `' + path.replaceAll('.0.', '.') + '` |'), path);
    }
    verify(run('fields[page]'), id);
  }
});

function renderContext() {
  const stub = {
    addEventListener() {},
    insertAdjacentHTML() {},
    querySelectorAll() {
      return [];
    },
    querySelector() {
      return stub;
    },
    focus() {},
    scrollTo() {},
  };
  const context = createContext({ document: stub, window: stub });
  const run = (source) => runInContext(source, context);
  for (const file of [
    'preview.js',
    'answers.js',
    'buildings.js',
    'steps.js',
    'sales.js',
    'claims.js',
    'walkthrough.js',
    'design.js',
  ])
    run(readFileSync('ui/design/' + file, 'utf8'));
  return run;
}

test('only reviewed statements have checkboxes, with no competing Yes or No controls', () => {
  const run = renderContext();
  const roles = JSON.parse(readFileSync('ui/design/statement-roles.json', 'utf8'));
  const seen = new Set();
  const verify = (key, text) => {
    const input = JSON.stringify(text);
    const plan = run('confirmationByText.get(' + input + ')');
    const html = run("field('test','','boolean'," + input + ')');
    if (!Object.hasOwn(roles, key)) {
      assert(!html.includes('type="checkbox"'), key);
      assert(html.includes('type="radio"'), key);
      return;
    }
    seen.add(key);
    assert(plan, key);
    assert(!html.includes('type="radio"') && !html.includes('<select'), key);
    const expected = roles[key];
    assert.equal(plan.parts.length, expected.length, key);
    const labels = Array.from(
      html.matchAll(/<label class="check"><input [^>]+>([^<]*)<\/label>/g),
      (match) => match[1],
    );
    const required = [];
    for (const [i, [sentence]] of plan.parts.entries()) {
      const escaped = run('escapeText(' + JSON.stringify(sentence) + ')');
      if (expected[i] === 'S') required.push(escaped);
      else assert(html.includes('<p>' + escaped + '</p>'), key + ' needs plain text for ' + sentence);
    }
    if (key !== 'EMPLOYMENT_EXPENSES_QUESTION') assert.deepEqual(labels, required, key);
  };
  for (const set of Object.values(run('prompts')))
    for (const [key, text] of Object.entries(set)) verify(key, text);
  for (const [key, { ask }] of Object.entries(run('checks'))) verify('scope.' + key, ask);
  assert.deepEqual([...seen].sort(), Object.keys(roles).sort());
});

test('only applicable ticks count and the farm summary points to each missing statement', () => {
  const run = renderContext();
  run(`
    const path='farming.meetsConditions';
    const summary={};
    const inputs=['one','two','three'].map(id=>({id,checked:false,labels:[{textContent:id}],closest(){return this.hidden}}));
    const group={dataset:{answer:path,style:'boolean'}};
    document.getElementById=()=>summary;
    app.querySelectorAll=selector=>selector==='[data-answer]'?[group]:inputs;
    inputs[2].hidden=true;
    syncConfirmations();
  `);
  assert.equal(run('values[path]'), 'false');
  assert.deepEqual(run('summary.innerHTML').match(/focus:\w+/g), ['focus:one', 'focus:two']);
  run('inputs[0].checked=true;inputs[1].checked=true;syncConfirmations()');
  assert.equal(run('values[path]'), 'true');
  assert(!run('summary.innerHTML').includes('focus:'));
  run('inputs[2].hidden=false;syncConfirmations()');
  assert.equal(run('values[path]'), 'false');
  assert.deepEqual(run('summary.innerHTML').match(/focus:\w+/g), ['focus:three']);
  run("group.dataset.style='words';syncConfirmations()");
  assert.equal(run('values[path]'), 'no');
  run('inputs[2].checked=true;syncConfirmations()');
  assert.equal(run('values[path]'), 'yes');
});

test('sales keep the correct owner, class, home questions and minimum-tax lines', () => {
  const run = renderContext();
  function screen(title, id) {
    return run(`reset(examples.findIndex(e=>e.title.startsWith('${title}')));page='${id}';entry()`);
  }
  const equipment = screen('Carpenter', 'businessCca');
  assert(equipment.includes('businessCca.classes.0.dispositions.1.proceeds'));
  assert(!equipment.includes('Class 50:'));
  const rental = screen('Landlord who sold', 'rentalIncome');
  assert(rental.includes('rentalIncome.cca.classes.0.dispositions.0.land.proceeds'));
  assert.equal(rental.split('I owned each Canadian rental in this group on my own.').length, 2);
  assert(rental.includes('I entered my ownership percentage'));
  const transfer = screen('Home received', 'homeSales');
  assert(transfer.includes('homeSales.0.spouseTransfer.rolloverConfirmed'));
  assert(!transfer.includes('homeSales.0.spouseTransfer.gainIsMine'));
  const land = screen('Land sale with minimum', 'homeSales');
  assert(!land.includes('homeSales.0.designatedYears'));
  const result = run('minimumResult(sample.lines)');
  for (const text of ['Minimum tax applies', '$5,203.73', '$2,601.87', '41700', '42000', '42800', '43500'])
    assert(result.includes(text), text);
  assert.equal(run('minimumResult(examples[0].lines)'), '');
});

test('the split keeps every reviewed statement and note exactly once, with stable input IDs', () => {
  const run = renderContext();
  // Make every trigger true to exercise even the rare branches. Then verify the
  // actual filters in the separate entry scenarios below.
  run('sectionApplies=()=>true;');
  for (const [screen, set] of Object.entries(run('preview.confirmations'))) {
    for (const [key] of Object.entries(set)) {
      if (
        !/^(t5013|farmLinked|farmBuilding|farmLand|rental|saleConditions|death\.|living\.|designationConditions|HOME_SALE|business|selfEmployment|farmCca|agriConditions|lateT4a|PENSION_SPLIT|INVESTMENT_EXPENSES)/.test(
          key,
        )
      )
        continue;
      const text = run('prompts.' + screen + '[' + JSON.stringify(key) + ']');
      const plan = run('confirmationByText.get(' + JSON.stringify(text) + ')');
      const expected = plan.parts.map(([sentence, checked]) => [
        run('escapeText(' + JSON.stringify(sentence) + ')'),
        checked,
      ]);
      const html = run("checkPanels('Check','test'," + JSON.stringify(text) + ')');
      const actual = Array.from(
        html.matchAll(/<label class="check"><input [^>]+>([^<]*)<\/label>|<p>([^<]*)<\/p>/g),
        (m) => [m[1] ?? m[2], m[1] !== undefined],
      );
      assert.deepEqual(actual, Array.from(expected), key);
      const ids = Array.from(html.matchAll(/ id="([^"]+)"/g), (m) => m[1]);
      assert.equal(ids.length, new Set(ids).size, key);
    }
  }
});

test('sample routes, conditional deductions, rental checks and pension treaty branches', () => {
  const run = renderContext();
  const screen = (start, page) =>
    run(`reset(examples.findIndex(e=>e.title.startsWith('${start}')));page='${page}';entry()`);
  run('reset(0)');
  for (const key of [
    'farmLandSales',
    'foreignPensions',
    'rentalIncome',
    'homeSales',
    'businessCca',
    'selfEmployment',
    'farming',
  ])
    assert(!run('route()').includes(key));
  const farm = screen('Farmer with earlier', 'farmLandSales');
  for (const key of Object.keys(run('fields.capitalGainsDeduction.history')))
    assert(farm.includes('name="capitalGainsDeduction.history.' + key + '"'), key);
  assert(!run("values['capitalGainsDeduction.history']='no';entry()").includes('history.investmentIncome'));
  assert(!run("values['farmLandSales.0.qualified']='no';entry()").includes('capitalGainsDeduction.'));
  assert(run("values['farmLandSales.0.loss']='true';entry()").includes('no loss restriction applies'));
  const pension = screen('Retiree with U.S.', 'foreignPensions');
  assert(pension.includes('foreignPensions.0.longTerm') && !pension.includes('foreignPensions.0.exemptAmount'));
  const other = run(
    "values['foreignPensions.0.kind']='other';values['foreignPensions.0.exemptAmount']='0.00';entry()",
  );
  assert(
    other.includes('foreignPensions.0.exemptAmount') &&
      !other.includes('foreignPensions.0.longTerm') &&
      !other.includes('foreignPensions.0.sourceExempt'),
  );
  assert(
    run(
      "selected.add('t5Slips');values['t5Slips.0.foreignCountry']='USA';values['t5Slips.0.box16']='1';entry()",
    ).includes('foreignPensions.0.sourceExempt'),
  );
  const rental = screen('Co-owner', 'rentalIncome');
  assert(rental.includes('name="rentalIncome.coOwnerExpenses"'));
  assert(
    !run("values['rentalIncome.ownershipPercent']='100';entry()").includes('name="rentalIncome.coOwnerExpenses"'),
  );
  const sold = screen('Landlord who sold', 'rentalIncome');
  for (const phrase of [
    'I used it only to earn rent.',
    'I was a Canadian tax resident throughout.',
    'I sold the land with the building.',
    'I entered my ownership percentage for this group of Canadian rentals.',
  ])
    assert(sold.includes('>' + phrase + '</label>'), phrase);
  assert(
    !run("counts['rentalIncome.cca.classes.0.dispositions']=0;entry()").includes('dispositions.0.land.proceeds'),
  );
});

test('each split property and pension input has a reachable labelled control', () => {
  const run = renderContext();
  for (const [page, title, variants] of [
    ['farmLandSales', 'Farmer with earlier', []],
    [
      'foreignPensions',
      'Retiree with U.S.',
      [
        "values['foreignPensions.0.kind']='other';values['foreignPensions.0.exemptAmount']='0.00';selected.add('foreignIncome');values['foreignIncome.0.country']='USA';values['foreignIncome.0.taxPaid']='1'",
      ],
    ],
    [
      'homeSales',
      'Home received',
      [
        "values['homeSales.0.spouseTransfer.kind']='living';values['homeSales.0.spouseTransfer.yearTransferred']='2024';values['homeSales.0.held365Days']='false'",
      ],
    ],
    [
      'rentalIncome',
      'Landlord who sold',
      [
        "values['rentalIncome.expenses.interestAndBankCharges']='50';values['rentalIncome.additionalProperties.0.ownershipPercent']='40';values['rentalIncome.cca.classes.0.hasPropertyAtYearEnd']='true';values['rentalIncome.cca.classes.0.dispositions.0.yearAcquired']='2024';values['rentalIncome.cca.classes.0.dispositions.0.held365Days']='false'",
      ],
    ],
    ['businessCca', 'Carpenter', []],
    [
      'farmCca',
      'Grain farmer',
      [
        "counts['farmCca.classes.0.dispositions']=1;values['farmCca.classes.0.class']='8'",
        "counts.farmLandSales=2;values['farmCca.classes.0.class']='1'",
      ],
    ],
    [
      'selfEmployment',
      'Carpenter',
      [
        "selected.add('t4aSlips');values['t4aSlips.0.box020']='1';values['selfEmployment.kind']='commission';values['selfEmployment.commissionMethod']='accrual'",
      ],
    ],
  ]) {
    run(`reset(examples.findIndex(e=>e.title.startsWith('${title}')));page='${page}';selected.add(page)`);
    const html = [run('entry()'), ...variants.map((v) => run(v + ';entry()'))].join('');
    function verify(schema, path) {
      if (schema && typeof schema === 'object' && !Array.isArray(schema)) {
        if (schema.repeat && typeof schema.repeat === 'string') return verify(schema.repeat, path);
        for (const [key, child] of Object.entries(schema))
          verify(child, path + '.' + (key === 'repeat' ? '0' : key));
      } else {
        assert(
          html.includes('data-confirm="' + path + '"') ||
            (html.includes('name="' + path + '"') &&
              (html.includes('for="' + path + '"') || html.includes('id="' + path + 'true"'))),
          path,
        );
      }
    }
    verify(run('fields[page]'), page);
    if (page === 'farmLandSales') verify(run('fields.capitalGainsDeduction'), 'capitalGainsDeduction');
  }
});

test('optional labels stay separate from engine answers and render as text', () => {
  const run = renderContext();
  run(
    "reset(1); updateName('first', 'Éli <img src=x>'); updateName('last','');updateName('partner','A&B');updateName('child0','<Sam>')",
  );
  assert(!run('JSON.stringify([values,preview])').includes('Éli'));
  assert(!run('about()+picker()+review()+result()').includes('<img src=x>'));
  assert.match(run('review()'), /A&amp;B/);
  assert.match(run("page='dependentChildren';entry()"), /&lt;Sam>/);
  assert.match(run('result()'), /Éli &lt;img src=x>’s 2025 estimate/);
  assert.equal(run('reset();fullName()'), '');
  assert.equal(run('childLabel(0)'), 'Child 1');
  assert.equal(run('estimateLabel()'), '2025 estimate');
});

test('Your year and About you reach every picker topic in the approved order', () => {
  const run = renderContext();
  const html = run('reset(1);about()+yearPage()');
  for (const key of run('entries')) {
    if (key === 'partner') assert(html.includes('name="maritalStatus"'));
    else if (key === 'dependentChildren') assert(html.includes('name="childrenAtHome"'));
    else assert.equal(html.split('id="year-' + key + '"').length, 2, key);
  }
  for (const key of run('Object.keys(topics)')) assert(html.includes('id="' + key + '"'), key);
  assert.equal(
    run("route().join(',')"),
    'about,year,pick,t4Slips,partner,dependentChildren,benefits,scope,review,result,nextSteps',
  );
  assert(run("values.extraSavings='true'; visibleGroups().some(g=>g.ids.includes('limitedPartnership'))"));
  run("reset();selected.add('t5013Slips')");
  assert(!run('yearPage().includes(checks.limitedPartnership.message)'));
  assert(run('scopePage().includes(points(checks.limitedPartnership.ask)[0])'));
  assert(run("reset(0);progress.t4Slips='In progress';unfinished().includes('t4Slips')"));
  assert(!run("progress.t4Slips='Done';unfinished().includes('t4Slips')"));
});

test('names come first and common claims stay visible on the two year pages', () => {
  const run = renderContext();
  for (const province of ['', 'Ontario', 'Saskatchewan']) {
    const about = run(`values.province='${province}';about()`);
    assert.deepEqual(
      [...about.matchAll(/<(?:input|select) [^>]*?id="([^"]+)"/g)].slice(0, 2).map((m) => m[1]),
      ['person-first', 'person-last'],
    );
    assert.equal(about.includes('id="birthYear"'), province === 'Saskatchewan');
  }
  const pages = run('reset(0);yearPage()')
    .split('<div data-panel=')
    .slice(1)
    .map((part) => part.split('<details')[0]);
  assert.match(pages[0], /Hi, Priya!/);
  assert.doesNotMatch(pages[1], /Hi,|In 2025, did you/);
  assert.match(pages[0], /id="year-otherDues"/);
  assert(pages[1].includes('Put money into an RRSP or first home savings account (FHSA)?'));
  for (const key of ['rrsp', 'fhsa', 'studentLoanInterest', 'homeBuyers', 'disabilityAmount'])
    assert(pages[1].includes('id="year-' + key + '"'), key);
  assert.equal(run('steps.review'), 'Review');
  assert.match(run('review()'), />Review for Priya Shah</);
});

test('deferred sections must be flagged on Welcome and Your year and absent from the picker', () => {
  const run = renderContext();
  assert.deepEqual(JSON.parse(run('JSON.stringify(preview.noScreenYet)')), noScreenYet);
  // Exercise the warning even when every section has a screen.
  run("preview.noScreenYet.futureClaim='Future claim & credit'");
  for (const [id, label] of Object.entries({ ...noScreenYet, futureClaim: 'Future claim & credit' })) {
    const escaped = run('escapeText(' + JSON.stringify(label) + ')');
    for (const screen of ['start()', 'yearPage()']) {
      const html = run(screen);
      assert(html.includes('Not covered yet') && html.includes('<li>' + escaped + '</li>'), id);
    }
    assert(!run('picker()').includes('id="' + id + '"'), id);
    assert(!run('yearPage()').includes('id="year-' + id + '"'), id);
  }
});

test('T5013 covers every input and only the applicable partnership statements', () => {
  const run = renderContext();
  run(
    "reset();page='t5013Slips';selected.add(page);selected.add('jointInvestmentConditions');counts['t5013Slips.0.foreign']=1",
  );
  const slip = (entries) =>
    run(
      'values=' +
        JSON.stringify(Object.fromEntries(Object.entries(entries).map(([k, v]) => ['t5013Slips.0.' + k, v]))) +
        ';entry()',
    );
  const base = { box002: '0', hasOtherBoxesOrCodes: 'false' };
  for (const extra of [
    {},
    { box104: '0.00' },
    { box104: '1', box002: '2' },
    { box104: '1', hasOtherBoxesOrCodes: 'true' },
  ])
    assert(!slip({ ...base, ...extra }).includes('data-answer="t5013Conditions"'));
  const limited = slip({
    ...base,
    box104: '-3',
    box210: '25',
    box215: '25',
    box107: '1',
    box151: '1',
    'foreign.0.box135': '5',
    'foreign.0.box171': '1',
  });
  const inactive = slip({ ...base, box002: '1', box116: '1' });
  assert(!limited.includes('.box116"') && !inactive.includes('.box104"'));
  const schema = run('fields.t5013Slips.repeat');
  for (const key of [
    ...Object.keys(schema).filter((k) => k !== 'foreign'),
    ...Object.keys(schema.foreign.repeat).map((k) => 'foreign.0.' + k),
  ])
    assert((limited + inactive).includes('name="t5013Slips.0.' + key + '"'), key);
  for (const [text, , tag] of run('preview.confirmations.t5013Slips.t5013ConditionsQuestion.parts')) {
    const label = run('escapeText(' + JSON.stringify(text) + ')');
    assert.equal(limited.includes(label), tag !== 'partnership:nonActive', text);
    assert.equal(
      inactive.includes(label),
      !tag || ['partnership:nonActive', 'partnership:business'].includes(tag),
      text,
    );
  }
  const sample = run("reset(examples.findIndex(e=>e.path.startsWith('partnership-slip/')));entry()");
  assert(sample.includes('value="-4300.00"'));
  assert(sample.includes('data-confirm="t5013Conditions"'));
});

test('farm buildings link parcels and ask only the applicable class and acquisition questions', () => {
  const run = renderContext();
  run(`reset(examples.findIndex(e=>e.path.startsWith('farm-building/02-')));page='farmCca';
 const at='farmCca.classes.0', sale=at+'.dispositions.0';`);
  const html = run('entry()');
  assert(!html.includes('name="farmCca.classes.0.dispositions.0.landSale"'));
  assert.equal(run("values[sale+'.landSale']"), '1');
  assert(html.includes('Add extra land as parcel 2'));
  assert(html.includes('You only need to do this if part of the land price moves'));
  assert(
    html.indexOf('name="farmCca.specialAcquisition"') < html.indexOf('data-answer="farmCca.meetsConditions"'),
  );
  assert(run('counts.farmLandSales=2;entry()').includes('name="farmCca.classes.0.dispositions.0.landSale"'));
  assert(run("buildingApplies('earlier') && movedPrice(0) && !movedPrice(1)"));
  assert(
    run(
      "!buildingApplies('special') && !buildingApplies('limited1') && !buildingApplies('timing1') && !needsClassCost(at)",
    ),
  );
  assert(
    run(
      "values[at+'.hasPropertyAtYearEnd']='true';needsClassCost(at)&&buildingApplies('limited1')&&!buildingApplies('limited3')",
    ),
  );
  assert(
    run(
      "values[at+'.hasPropertyAtYearEnd']='false';counts[at+'.dispositions']=2;buildingApplies('timing1.2')&&!buildingApplies('timing1.1')&&!buildingApplies('limited1')",
    ),
  );
  assert(run("values['farmCca.specialAcquisition']='true';buildingApplies('limited1')"));
  assert(run("values[at+'.additions']='50';buildingApplies('timing1.1')"));
  assert(
    run(
      "values[sale+'.proceeds']='70000';!buildingApplies('timing1')&&!buildingApplies('limited1')&&!buildingApplies('earlier')",
    ),
  );
  assert(
    run(
      "reset(examples.findIndex(e=>e.path.startsWith('farm-building/01-'))); !buildingApplies('earlier')&&!movedPrice(0)",
    ),
  );
  const parts = run("preview.confirmations.farmCca['farmBuildingChecks.full'].parts");
  for (const [prefix, rule] of [
    ['No one connected to me sold', 'earlier'],
    ['No building in this class', 'limited1'],
    ['In the 3 years', 'earlier'],
  ])
    assert(parts.some(([text, tick, tag]) => text.startsWith(prefix) && tick && tag === 'building:' + rule));
});
