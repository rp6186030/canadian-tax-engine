import { expect, test } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { farmLandConditions } from '../../../engine/input/sections/farmLandQuestions';
import { t3ConditionsQuestion } from '../../../engine/input/sections/t3';
import { t5013ConditionsQuestion } from '../../../engine/input/sections/t5013Questions';
import { rentalSaleConditions } from '../../../engine/input/sections/rentalSales';
import { forQuestions, toEntries, type Ready } from '../entries';
import { finish, tick, unfinished } from '../answers';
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
  expect(prompts('rental-sale/05-half-owner-keeps-second-rental')
    ['rentalIncome.cca.classes.0.dispositions.0.meetsConditions']).toBe(rentalSaleConditions(true));
  const us = prompts('foreign-pension/01-us-social-security-oas-cpp');
  expect(us['foreignPensions.0.longTerm']).toBeTruthy();
  expect(us['foreignPensions.0.exemptAmount']).toBeUndefined();
});

test('a new field on an earlier page reopens the topic and keeps the previous value out while hidden', () => {
  const { draft, form } = fixture('benefits/03-couple-three-children');
  const path = 'benefits.children.0.disabilityTaxCredit';
  const describe = () => {
    const { prompts } = forQuestions(draft, form);
    return prompts[path] ? form : form.filter(c => c.path !== path);
  };
  const app = session(draft, describe);
  expect(app.run().status).toBe('estimate');
  app.edit('about', d => { d.values['benefits.children.0.ccb'] = 'false'; });
  expect(app.result).toBeUndefined();
  expect(unfinished(draft, describe())).toContain('benefits');
  finish(draft, 'about', describe());
  finish(draft, 'benefits', describe());
  const result = toEntries(draft, describe());
  if (result.kind !== 'ready') throw Error(JSON.stringify(result.problems));
  expect(result.leftOut).toContain(path);
  expect(result.entries.benefits).not.toHaveProperty('children.0.disabilityTaxCredit');
  expect(draft.values[path]).toBe('none');
  app.edit('about', d => { d.values['benefits.children.0.ccb'] = 'true'; });
  finish(draft, 'about', describe());
  expect(unfinished(draft, describe())).toEqual(['benefits']);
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
