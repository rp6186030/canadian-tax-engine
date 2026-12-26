import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { ESTIMATE_NOTICE } from '../../../engine/return';
import { toEntries } from '../entries';
import { sample } from '../sample';
import { reference } from './fixtures';

test('the only example uses the exact inputs of 04-middle', () => {
  const { draft, form } = sample();
  expect(toEntries(draft, form)).toStrictEqual({ kind: 'ready', entries: reference('04-middle'), leftOut: [] });
});

test('build a standalone classic script with a CSP and display the hand-worked balance', () => {
  const html = execFileSync(process.execPath, ['ui/app/build.mjs', '--stdout'], { encoding: 'utf8', maxBuffer: 4_000_000 });
  expect(html.match(/<script\b/gi)).toHaveLength(1);
  expect(html).not.toMatch(/<link\b|<iframe\b|tests\/returns|ui\/design|snapshotExamples|readFileSync|7,004\.09/);
  const script = /<script>([\s\S]+?)<\/script>/.exec(html)![1]!;
  const css = /<style>([\s\S]+?)<\/style>/.exec(html)![1]!;
  const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html)![1]!;
  const hash = (text: string) => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
  expect(policy.split('; ')).toEqual([
    "default-src 'none'", "connect-src 'none'", "frame-src 'none'", "base-uri 'none'", "form-action 'none'",
    'script-src ' + hash(script), 'style-src ' + hash(css),
  ]);
  const dom = { h1: {}, output: {}, '#notice': {} };
  runInNewContext(script, { document: { querySelector: (key: keyof typeof dom) => dom[key] } });
  expect(dom).toEqual({
    h1: { textContent: 'Estimated balance owing' }, output: { textContent: '$7,004.09' },
    '#notice': { textContent: ESTIMATE_NOTICE },
  });
});
