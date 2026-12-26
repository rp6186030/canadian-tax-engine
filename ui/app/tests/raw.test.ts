import { expect, test, vi } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { Reader, join } from '../../../engine/input/reader';
import { fieldAt } from '../fields';
import { files, reference } from './fixtures';

test('7. every key accepted by an engine reader, including omitted and stopping keys, has a typed adapter path', () => {
  const missing = new Set<string>();
  const seen = new Set<string>();
  const record = (path: string, type?: string) => {
    const key = path.replace(/\[\d+\]/g, '.0');
    if (key === 'taxYear') return;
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
  const object = proto.object;
  vi.spyOn(proto, 'object').mockImplementation(function(this: Reader, value, path, keys) {
    for (const key of keys) record(join(path, key));
    return object.call(this, value, path, keys);
  });
  const money = proto.money;
  vi.spyOn(proto, 'money').mockImplementation(function(this: Reader, obj, key, path, negative) {
    record(join(path, key), 'money');
    return money.call(this, obj, key, path, negative);
  });
  const optional = proto.optionalMoney;
  vi.spyOn(proto, 'optionalMoney').mockImplementation(function(this: Reader, obj, key, path) {
    record(join(path, key), 'money');
    return optional.call(this, obj, key, path);
  });
  const choice = proto.choice;
  vi.spyOn(proto, 'choice').mockImplementation(function(this: Reader, obj, key, path, choices) {
    record(join(path, key), 'string');
    return choice.call(this, obj, key, path, choices);
  });
  const bool = proto.boolean;
  vi.spyOn(proto, 'boolean').mockImplementation(function(this: Reader, obj, key, path) {
    record(join(path, key), 'boolean');
    return bool.call(this, obj, key, path);
  });
  const integer = proto.integer;
  vi.spyOn(proto, 'integer').mockImplementation(function(this: Reader, obj, key, min, max, message, path = '') {
    record(join(path, key), 'number');
    return integer.call(this, obj, key, min, max, message, path);
  });
  try { for (const file of files) checkInput(reference(file)); }
  finally { vi.restoreAllMocks(); }
  expect([...missing].sort()).toEqual([]);
  expect(seen).toContain('t4Slips.0.box95');
});
