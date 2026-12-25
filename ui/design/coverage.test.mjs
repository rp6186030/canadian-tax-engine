import { createContext, runInContext } from 'node:vm';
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
  const stub = {
    addEventListener() {},
    querySelector() {
      return stub;
    },
    focus() {},
    scrollTo() {},
  };
  const context = createContext({ document: stub, window: stub });
  const run = (source) => runInContext(source, context);
  for (const file of ['preview.js', 'claims.js', 'design.js']) run(readFileSync('ui/design/' + file, 'utf8'));
  const map = readFileSync('ui/design/README.md', 'utf8');
  run(`
    selected=new Set([...Object.keys(claimScreens),'t4Slips']);
    values={
      'farming.agriPrograms':'false','farming.method':'cash',
      'northernResidents.qualifies':'true','t4Slips.0.box31':'1',
      'fhsa.openedFirstIn2025':'false',hasWithdrawals:'true',
      'fhsa.withdrawals.firstQualifyingIn2024':'true','fhsa.withdrawals.priorTaxableWithdrawal':'true'
    };
    counts={'northernResidents.travellers':1,'fhsa.withdrawals.slips':1};
  `);
  for (const id of ['farming', 'northernResidents', 'fhsa', 'disabilitySupports']) {
    assert(run('picker()').includes('id="' + id + '"'));
    const html = run('page="' + id + '";entry()');
    function verify(type, path) {
      if (typeof type === 'object' && !Array.isArray(type)) {
        for (const [key, v] of Object.entries(type)) verify(v, path + '.' + (key === 'repeat' ? '0' : key));
        return;
      }
      assert(html.includes('name="' + path + '"'), path);
      assert(html.includes('for="' + path + '"') || html.includes('id="' + path + 'true"'), path);
      assert(map.includes('| `' + path.replaceAll('.0.', '.') + '` |'), path);
    }
    verify(run('fields[page]'), id);
  }
});
