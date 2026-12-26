import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';

import { officialURL } from '../labels';

test('only HTTPS government destinations can be opened on request', () => {
  for (const host of ['www.canada.ca','canada.ca','www.saskatchewan.ca','saskatchewan.ca']) {
    const url = 'https://' + host + '/filing';
    expect(officialURL(url)).toBe(url);
  }
  for (const url of ['http://canada.ca','javascript:void(0)','https://saskatchewan.ca.example.com',
    'https://xcanada.ca', 'https://canada.ca@elsewhere.ca', 'https://other@canada.ca', 'https://canada.ca:8080'])
    expect(() => officialURL(url)).toThrow();
});

test('build a standalone classic script with a CSP and no samples', () => {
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
  expect(html).toContain('<template id="desk">');
  expect(script).toContain('Will you get money back or owe?');
  expect(script).not.toMatch(/140123\.45|04-middle|preview\.js|sample\.input|fixture\(|innerHTML/);
});
