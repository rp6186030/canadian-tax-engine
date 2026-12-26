import { expect, test } from 'vitest';
import { FOREIGN_INCOME_QUESTION, FOREIGN_TAX_QUESTION, TREATY_EXEMPT_QUESTION } from '../../../engine/input/sections/foreignIncome';
import { farmConfirmation } from '../questions';
import { classCostStatement, connectedLandSale, earlierLandGains } from '../../../engine/input/sections/buildingSaleQuestions';
import { farmBuildingQuestions, farmStructureQuestions, linkedLandConditions } from '../../../engine/input/sections/farmBuildingQuestions';
import { farmCcaConditionsQuestion } from '../../../engine/input/sections/farmCca';
import { checkInput } from '../../../engine/input/check-input';
import { farmLandConditions, farmLandQuestions } from '../../../engine/input/sections/farmLandQuestions';
import { t3ConditionsQuestion } from '../../../engine/input/sections/t3';
import { t5013ConditionsQuestion } from '../../../engine/input/sections/t5013Questions';
import { rentalSaleConditions } from '../../../engine/input/sections/rentalSales';
import { controls, forQuestions, toEntries, type Ready } from '../entries';
import { tick } from '../answers';
import { finish, unfinished } from '../entries';
import { estimate, session } from '../estimate';
import { fixture, reference } from './fixtures';

test('loss questions use the engine gain on each parcel', () => {
  const { draft, form } = fixture('farm-land/05-rental-loss-and-prior-capital-loss');
  const result = forQuestions(draft, form);
  expect(result.prompts['farmLandSales.0.meetsConditions']).toBe(farmLandConditions(false));
  expect(result.prompts['farmLandSales.1.meetsConditions']).toBe(farmLandConditions(true));
  expect(Object.keys(result).sort()).toEqual(['kind', 'problems', 'prompts']);
  // @ts-expect-error The calculation boundary accepts Ready only.
  const notReady: Ready = result;
  expect(notReady.kind).toBe('questions');
});

test('the exact wording follows the current T3 boxes, even before confirmation', () => {
  const file = 't3-slips/01-ordinary-fund';
  const { draft, form } = fixture(file);
  const check = checkInput(reference(file));
  if (check.status !== 'supported') throw Error('Expected a supported fixture');
  delete draft.values.t3Conditions;
  const pending = () => forQuestions(draft, form, ['t3Conditions']);
  expect(pending().prompts.t3Conditions).toBe(t3ConditionsQuestion(check.input.t3Slips));
  draft.values['t3Slips.0.box42'] = '0.00';
  expect(pending().prompts.t3Conditions).not.toContain('Box 42');
  expect(estimate(draft, form).status).toBe('invalid');
});

test('partnership, rental and foreign pension wording uses real slips and classes', () => {
  const file = 'partnership-slip/06-two-slips-foreign-tax-and-net-capital-loss';
  const check = checkInput(reference(file));
  if (check.status !== 'supported') throw Error('Expected a supported fixture');
  const prompts = (name: string) => {
    const { draft, form } = fixture(name);
    return forQuestions(draft, form).prompts;
  };
  expect(prompts(file).t5013Conditions).toBe(t5013ConditionsQuestion(check.input.t5013Slips));
  const rental = 'rental-sale/05-half-owner-keeps-second-rental';
  const checked = checkInput(reference(rental));
  if (checked.status !== 'supported' || !checked.input.rentalIncome?.cca) throw Error('Expected a rental sale');
  expect(prompts(rental)['rentalIncome.cca.classes.0.dispositions.0.meetsConditions'])
    .toBe(rentalSaleConditions(checked.input.rentalIncome.cca.classes[0]!));
  const us = prompts('foreign-pension/01-us-social-security-oas-cpp');
  expect(us['foreignPensions.0.longTerm']).toBeTruthy();
  expect(us['foreignPensions.0.exemptAmount']).toBeUndefined();
});

test('a new field on an earlier page reopens the topic and keeps the previous value out while hidden', () => {
  const { draft, form } = fixture('benefits/03-couple-three-children');
  const path = 'benefits.children.0.disabilityTaxCredit';

  const app = session(draft, form);
  expect(app.run().status).toBe('estimate');
  app.edit('about', d => { d.values['benefits.children.0.ccb'] = 'false'; });
  expect(app.result).toBeUndefined();
  expect(unfinished(draft, form)).toContain('benefits');
  finish(draft, 'about', form);
  finish(draft, 'benefits', form);
  const result = toEntries(draft, form);
  if (result.kind !== 'ready') throw Error(JSON.stringify(result.problems));
  expect(result.leftOut).toContain(path);
  expect(result.entries.benefits).not.toHaveProperty('children.0.disabilityTaxCredit');
  expect(draft.values[path]).toBe('none');
  app.edit('about', d => { d.values['benefits.children.0.ccb'] = 'true'; });
  finish(draft, 'about', form);
  expect(unfinished(draft, form)).toEqual(['benefits']);
  expect(app.run().status).toBe('invalid');
});

test('unseen, unticked, unfinished and replaced statements differ across steps', () => {
  const { draft, form } = fixture('t3-slips/01-ordinary-fund');
  const path = 't3Conditions';
  const control = form.find(c => c.path === path)!;
  const [lead, ...items] = forQuestions(draft, form).prompts[path]!.split('\n');
  control.prompt = lead!;
  // The screen supplies only reviewed statements, never instructions.
  control.statements = [items[0]!, items[1]!];
  const read = () => estimate(draft, form).status;
  tick(draft, path, items[0]!, true);
  finish(draft, 't3Slips', form);
  expect(read()).toBe('invalid');
  expect(unfinished(draft, form)).toContain('t3Slips');
  expect(estimate(draft, form)).toMatchObject({ problems: [
    { box: path, message: 'Review every statement before continuing.' },
    { page: 't3Slips', message: 'Finish this page before continuing.' },
  ] });
  tick(draft, path, items[1]!, false);
  expect(read()).toBe('invalid');
  finish(draft, 't3Slips', form);
  expect(read()).toBe('unsupported');
  tick(draft, path, items[1]!, true);
  finish(draft, 't3Slips', form);
  expect(read()).toBe('estimate');
  control.statements = [items[0]!, items[1]! + ' Revised.'];
  expect(unfinished(draft, form)).toContain('t3Slips');
  finish(draft, 't3Slips', form);
  expect(read()).toBe('invalid');
});

test('a lower sale price adds three exact building statements and reopens the linked parcel', () => {
  const file = 'farm-building/03-agristability-barn-recapture';
  const { draft, form } = fixture(file);
  const farm = 'farmCca.meetsConditions';
  const land = 'farmLandSales.0.meetsConditions';
  const paths = [farm, land] as const;
  const read = () => forQuestions(draft, form, paths);

  for (const path of paths) delete draft.values[path];
  for (const path of paths) delete draft.ticks[path];
  const initial = read();
  const check = checkInput(reference(file));
  if (check.status !== 'supported' || !check.input.farmCca) throw Error('Expected building sale');
  expect(initial.prompts[farm]).toBe(farmCcaConditionsQuestion(check.input.farmCca, 'ordinary'));
  expect(initial.prompts[land]).toBe(linkedLandConditions(check.input, false)[0]);
  expect(initial.prompts['farmCca.classes.0.classCapitalCost']).toBe(farmBuildingQuestions.classCapitalCost);
  expect(initial.prompts['farmCca.specialAcquisition']).toBe(farmBuildingQuestions.specialAcquisition);
  expect(initial.prompts['farmCca.classes.0.dispositions.0.landSale']).toBeUndefined();
  for (const path of paths) {
    for (const sentence of farmConfirmation(initial, path)!.statements) tick(draft, path, sentence, true);
  }
  const done = () => {
    finish(draft, 'farmCca', form);
    finish(draft, 'farmLandSales', form);
  };
  done();
  const app = session(draft, form);
  expect(app.run().status).toBe('estimate');
  app.edit('farmCca', d => { d.values['farmCca.classes.0.dispositions.0.proceeds'] = '$12,000'; });
  expect(app.result).toBeUndefined();
  expect(unfinished(draft, form).sort()).toEqual(['farmCca', 'farmLandSales']);
  const extra = (path: typeof paths[number]) =>
    farmConfirmation(read(), path)!.statements.filter(s => !Object.hasOwn(draft.ticks[path]!, s));
  const added = extra(farm);
  expect(added).toEqual([
    classCostStatement('6'),
    earlierLandGains('T4002'),
    connectedLandSale,
  ]);
  expect(extra(land)).toHaveLength(1);
  expect(read().prompts[land]).toBe(farmLandConditions(false, { building: true, split: true, specialAcquisition: false }));
  for (const sentence of extra(land)) tick(draft, land, sentence, true);
  for (const sentence of added) {
    done();
    expect(app.run().status).toBe('invalid');
    tick(draft, farm, sentence, true);
  }
  done();
  expect(app.run().status).toBe('estimate');
  app.edit('farmCca', d => { d.values['farmCca.classes.0.dispositions.0.proceeds'] = '32345.62'; });
  done();
  expect(app.run().status).toBe('estimate');
  app.edit('farmCca', d => { d.values['farmCca.classes.0.dispositions.0.proceeds'] = '12000'; });
  done();
  expect(extra(farm)).toEqual(added);
  expect(extra(land)).toHaveLength(1);
  expect(app.run().status).toBe('invalid');
});

test('a structure uses its own prompts and changing its kind retires prior ticks', () => {
  const file = 'farm-structure/05-agristability-silo-and-auger';
  const { draft, form } = fixture(file);
  const app = session(draft, form);
  const sale = 'farmCca.classes.0.dispositions.0.';
  const farm = 'farmCca.meetsConditions';
  const read = () => forQuestions(draft, form).prompts;
  const check = checkInput(reference(file));
  if (check.status !== 'supported' || !check.input.farmCca) throw Error('Expected a structure');
  const prompts = read();
  expect(prompts[farm]).toBe(farmCcaConditionsQuestion(check.input.farmCca, 'ordinary'));
  expect(prompts['farmLandSales.0.structures']).toBe(farmLandQuestions.structures);
  expect(prompts['farmLandSales.0.meetsConditions']).toBe(linkedLandConditions(check.input, false)[0]);
  expect(prompts[sale + 'structure']).toBe(farmStructureQuestions.structure);
  expect(prompts[sale + 'capitalCost']).toBe(farmStructureQuestions.capitalCost);
  expect(prompts[sale + 'wellEquipment']).toBeUndefined();
  expect(prompts['farmCca.classes.0.dispositions.1.structure']).toBeUndefined();
  expect(app.run().status).toBe('estimate');
  app.edit('farmCca', d => { d.values[sale + 'structure'] = 'wellEquipment'; });
  expect(read()[sale + 'wellEquipment']).toBe(farmStructureQuestions.wellEquipment);
  expect(draft.ticks[farm]).toEqual({});
  finish(draft, 'farmCca', form);
  expect(app.run().status).toBe('invalid');
  app.edit('farmCca', d => {
    d.values[sale + 'structure'] = 'building';
    d.values[sale + 'proceeds'] = '36000'; // A below-cost building would also require the whole class cost.
  });
  expect(read()[sale + 'capitalCost']).toBe(farmBuildingQuestions.capitalCost);
  expect(read()[sale + 'wellEquipment']).toBeUndefined();
});

test('the rental sale checklist follows the class and price, including a price changed back', () => {
  const file = 'rental-price/02-continuing-class-balance';
  const { draft, form } = fixture(file);
  const app = session(draft, form);
  const sale = 'rentalIncome.cca.classes.0.dispositions.0.';
  const path = sale + 'meetsConditions';
  const group = () => controls(draft, form).find(c => c.path === path)!;
  const checked = checkInput(reference(file));
  if (checked.status !== 'supported' || !checked.input.rentalIncome?.cca) throw Error('Expected rental property');
  const prompt = rentalSaleConditions(checked.input.rentalIncome.cca.classes[0]!);
  const bullets = prompt.split('\n').filter(s => s.startsWith('- ')).map(s => s.slice(2));
  expect(group()).toMatchObject({ prompt, statements: bullets });
  expect(bullets).toContain(earlierLandGains('T4036'));
  expect(bullets).toContain(connectedLandSale);
  expect(app.run().status).toBe('estimate');
  app.edit('rentalIncome', d => { d.values[sale + 'proceeds'] = '60000'; });
  expect(group().statements).not.toContain(connectedLandSale);
  app.edit('rentalIncome', d => { d.values[sale + 'proceeds'] = '17000.67'; });
  expect(group().statements).toEqual(bullets);
  expect(draft.ticks[path]![connectedLandSale]).toBeUndefined();
  finish(draft, 'rentalIncome', form);
  expect(app.run().status).toBe('invalid');
  for (const sentence of bullets) tick(draft, path, sentence, true);
  finish(draft, 'rentalIncome', form);
  expect(app.run().status).toBe('estimate');
});

test('the building acquisition choices change both confirmations and stay out of the engine', () => {
  const file = 'farm-building/02-shop-calculation-a';
  const { draft, form } = fixture(file);
  const initial = forQuestions(draft, form).prompts;
  delete draft.values['farmCca.specialAcquisition'];
  expect(estimate(draft, form).status).toBe('invalid');
  draft.values['farmCca.specialAcquisition'] = 'true';
  const waiting = forQuestions(draft, form).prompts;
  expect(waiting['farmCca.meetsConditions']).toBeUndefined();
  expect(waiting['farmCca.inheritedThisYear']).toBeTruthy();
  draft.values['farmCca.inheritedThisYear'] = 'false';
  const special = forQuestions(draft, form).prompts;
  for (const path of ['farmCca.meetsConditions', 'farmLandSales.0.meetsConditions'])
    expect(special[path]).not.toEqual(initial[path]);
  expect(special['farmCca.inheritedThisYear']).toBeTruthy();
  finish(draft, 'farmCca', form);
  expect(estimate(draft, form).status).toBe('invalid');
  draft.values['farmCca.inheritedThisYear'] = 'false';
  for (const path of ['farmCca.meetsConditions', 'farmLandSales.0.meetsConditions'] as const)
    for (const item of farmConfirmation(forQuestions(draft, form), path)!.statements) tick(draft, path, item, true);
  finish(draft, 'farmCca', form);
  finish(draft, 'farmLandSales', form);
  const ready = toEntries(draft, form);
  expect(ready.kind === 'ready' && ready.entries).toStrictEqual(reference(file));
  draft.values['farmCca.specialAcquisition'] = 'false';
  expect(toEntries(draft, form).leftOut).toContain('farmCca.inheritedThisYear');
});

test('foreign confirmations and treaty questions track other slips in the same country', () => {
  const { draft, form } = fixture('foreign-income/03-two-country-sheets');
  const treaty = 't5Slips.1.treatyExempt';
  const prompts = () => forQuestions(draft, form).prompts;
  expect(prompts().foreignIncomeConditions).toBe(FOREIGN_INCOME_QUESTION);
  expect(prompts().foreignTaxConditions).toBe(FOREIGN_TAX_QUESTION);
  draft.values['t5Slips.1.box16'] = '';
  expect(prompts()[treaty]).toBeUndefined();
  draft.values['t5Slips.1.foreignCountry'] = 'USA';
  expect(prompts()[treaty]).toBe(TREATY_EXEMPT_QUESTION);
  expect(estimate(draft, form)).toMatchObject({ status: 'invalid', problems: [{ box: treaty }] });
  draft.values[treaty] = 'false';
  form.push({ path: treaty });
  expect(prompts()[treaty]).toBe(TREATY_EXEMPT_QUESTION);
  draft.values['t5Slips.0.box16'] = '';
  expect(prompts()[treaty]).toBeUndefined();
  expect(prompts().foreignTaxConditions).toBeUndefined();
});
