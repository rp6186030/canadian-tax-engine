import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'vite';

const root = import.meta.dirname;
const [bundle] = await build({
  root, publicDir: false, configFile: false, logLevel: 'silent',
  build: {
    target: 'es2022', write: false, reportCompressedSize: false,
    lib: { entry: join(root, 'main.ts'), formats: ['iife'], name: 'BrightTax' },
  },
});
const [chunk] = bundle.output;
if (bundle.output.length !== 1 || chunk.type !== 'chunk' || chunk.imports.length || chunk.dynamicImports.length)
  throw Error('The page needs a single script with no outside files.');
const script = chunk.code.replace(/<\/script/gi, '<\\/script').replaceAll('\r\n', '\n');
const read = file => readFile(join(root, file), 'utf8');
const [base, extra, artwork, shell] = await Promise.all([
  read('../design/style.css'), read('style.css'), read('../design/desk.svg'), read('../design/index.html'),
]);
const css = (base + '\n' + extra).replaceAll('\r\n', '\n');
const frame = shell.slice(shell.indexOf('<header>'), shell.indexOf('</footer>') + '</footer>'.length);
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
const policy = [
  "default-src 'none'", "connect-src 'none'", "frame-src 'none'", "base-uri 'none'", "form-action 'none'",
  'script-src ' + hash(script), 'style-src ' + hash(css),
].join('; ');
const html = `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BrightTax · Canada 2025</title>
<style>${css}</style>
</head>
<body>
${frame}
<template id="desk">${artwork.replace('<svg ', '<svg aria-hidden="true" ')}</template>
<script>${script}</script>
</body>
</html>
`;
if (process.argv.includes('--stdout')) process.stdout.write(html);
else {
  const out = join(root, 'dist');
  await mkdir(out, { recursive: true });
  await writeFile(join(out, 'BrightTax.html'), html);
  console.log('Open ui/app/dist/BrightTax.html');
}
