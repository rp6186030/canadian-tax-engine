import { expect, test } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { Reader, join } from '../../../engine/input/reader';
import { fieldAt } from '../fields';
import { files, reference } from './fixtures';

test('7. every key accepted by an engine reader, including omitted and stopping keys, has a typed adapter path', () => {
  const missing = new Set<string>();
  const seen = new Set<string>();
  const visited = new Set<string>();
  const record = (path: string, type?: string) => {
    const identity = path + ':' + type;
    if (visited.has(identity)) return;
    visited.add(identity);
    const key = path.replace(/\[\d+\]/g, '.0');
    if (key === 'taxYear') return;
    if (key === 't3Slips.0.box16' || key === 't4Slips.0.claim85' || key === 't4Slips.0.portion85') missing.add(key + ' is currently app-only');
    const field = fieldAt(key);
    // These are rejection-only T5 identifiers. They must stay out of the app.
    if (/^t5Slips\.0\.box(22|28|29)$/.test(key)) {
      if (field) missing.add(key + ' must stay private');
      return;
    }
    seen.add(key);
    if (!field || (type && field !== type)) missing.add(key + ' expected ' + (type ?? 'path') + ' found ' + typeof field + ' ' + field);
  };
  // Collect what the actual readers accept, not just keys present in the
  // fixtures or retained on TaxInput. One populated row exposes its full list.
  const proto = Reader.prototype;
  // No call history is needed. Saving hundreds of thousands of mock
  // arguments can dominate the test when Chrome is running alongside it.
  const original = Object.getOwnPropertyDescriptors(proto);
  const object = proto.object;
  proto.object = function(this: Reader, value, path, keys) {
    for (const key of keys) record(join(path, key));
    return object.call(this, value, path, keys);
  };
  const money = proto.money;
  proto.money = function(this: Reader, obj, key, path, negative) {
    record(join(path, key), 'money');
    return money.call(this, obj, key, path, negative);
  };
  const optional = proto.optionalMoney;
  proto.optionalMoney = function(this: Reader, obj, key, path) {
    record(join(path, key), 'money');
    return optional.call(this, obj, key, path);
  };
  const choice = proto.choice;
  proto.choice = function(this: Reader, obj, key, path, choices) {
    record(join(path, key), 'string');
    const result = choice.call(this, obj, key, path, choices);
    return choices.find(item => item === result);
  };
  const bool = proto.boolean;
  proto.boolean = function(this: Reader, obj, key, path) {
    record(join(path, key), 'boolean');
    return bool.call(this, obj, key, path);
  };
  const integer = proto.integer;
  proto.integer = function(this: Reader, obj, key, min, max, message, path = '') {
    record(join(path, key), 'number');
    return integer.call(this, obj, key, min, max, message, path);
  };
  try { for (const file of files) checkInput(reference(file)); }
  finally { Object.defineProperties(proto, original); }
  expect([...missing].sort()).toEqual([]);
  expect(seen).toContain('t4Slips.0.box95');
});
