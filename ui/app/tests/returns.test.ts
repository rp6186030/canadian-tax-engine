import { isDeepStrictEqual } from 'node:util';
import { expect, test } from 'vitest';
import { calculateReturn } from '../../../engine/return';
import { parseRateFile } from '../../../engine/rate-file';
import federal from '../../../data/2025/federal.json';
import saskatchewan from '../../../data/2025/saskatchewan.json';
import { files, fixture, reference } from './fixtures';
import { forQuestions, toEntries } from '../entries';
import { estimate } from '../estimate';

const rates = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
test.each(files)('%s matches the direct engine call', file => {
  const { draft, form } = fixture(file);
  const input = reference(file);
  expect(forQuestions(draft, form).problems).toEqual([]);
  const actual = toEntries(draft, form);
  if (actual.kind !== 'ready') throw new Error(JSON.stringify(actual.problems.slice(0, 3)));
  expect(actual.leftOut).toEqual([]);
  if (!isDeepStrictEqual(actual.entries, input)) expect(actual.entries).toStrictEqual(input);
  const direct = calculateReturn(input, rates);
  const answer = estimate(draft, form);
  expect(answer.status).toBe(direct.status);
  if (answer.status === 'estimate' && direct.status === 'estimate') {
    const { lines, leftOut, ...rest } = answer;
    const { result, ...expected } = direct;
    expect(leftOut).toEqual([]);
    if (!isDeepStrictEqual(rest, expected)) expect(rest).toStrictEqual(expected);
    if (!isDeepStrictEqual(lines, result.lines)) expect(lines).toStrictEqual(result.lines);
  } else if (answer.status === 'unsupported' && direct.status === 'unsupported') {
    expect(answer.reasons.map(({ code, field, cra, message }) => ({ code, field, cra, message })))
      .toStrictEqual(direct.reasons);
  } else throw new Error('Unexpected entry problem');
});
