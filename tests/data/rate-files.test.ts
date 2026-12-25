import {
  lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { parseRateFile } from '../../engine/rate-file';

const REPO_DATA_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../data');
const RATE_FILE_PATH = /^([0-9]{4})\/(federal|saskatchewan)\.json$/;

function todayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

type DiscoveredEntry =
  | { readonly kind: 'file'; readonly relPath: string }
  | { readonly kind: 'emptyDir'; readonly relPath: string }
  | { readonly kind: 'nonRegular'; readonly relPath: string; readonly detail: string };

function collectEntries(currentDir: string, prefix: string, out: DiscoveredEntry[]): void {
  const names = readdirSync(currentDir).sort((a, b) => a.localeCompare(b));
  let visibleCount = 0;

  for (const name of names) {
    const relPath = prefix === '' ? name : `${prefix}/${name}`;
    const fullPath = join(currentDir, name);
    // lstat does not follow symlinks, so symlinked files, folders, README.md, and .DS_Store are caught.
    const stat = lstatSync(fullPath);

    if (stat.isSymbolicLink()) {
      visibleCount += 1;
      out.push({ kind: 'nonRegular', relPath, detail: 'symbolic links are not allowed' });
      continue;
    }
    if (stat.isDirectory()) {
      visibleCount += 1;
      collectEntries(fullPath, relPath, out);
      continue;
    }
    if (stat.isFile()) {
      // macOS Finder creates regular .DS_Store files automatically and git ignores them.
      if (name === '.DS_Store') continue;
      visibleCount += 1;
      out.push({ kind: 'file', relPath });
      continue;
    }

    visibleCount += 1;
    out.push({ kind: 'nonRegular', relPath, detail: 'must be a regular file or directory' });
  }

  if (visibleCount === 0 && prefix !== '') {
    out.push({ kind: 'emptyDir', relPath: `${prefix}/` });
  }
}

function joinKeyPath(base: string, key: string): string {
  const safe = /^[A-Za-z0-9_-]+$/.test(key);
  if (base === '') return safe ? key : `[${JSON.stringify(key)}]`;
  return safe ? `${base}.${key}` : `${base}[${JSON.stringify(key)}]`;
}

// JSON.parse silently keeps the last duplicate key, so scan valid JSON text for duplicates.
function findDuplicateJsonKeys(rawText: string): string[] {
  const duplicates: string[] = [];
  let pos = 0;

  function skipWs(): void {
    while (pos < rawText.length) {
      const ch = rawText[pos];
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
        pos += 1;
      } else {
        break;
      }
    }
  }

  function readString(): string {
    const start = pos;
    pos += 1; // opening quote
    while (pos < rawText.length) {
      const ch = rawText[pos];
      if (ch === '\\') {
        pos += 2;
      } else if (ch === '"') {
        pos += 1;
        return JSON.parse(rawText.slice(start, pos)) as string;
      } else {
        pos += 1;
      }
    }
    return '';
  }

  function scanValue(path: string): void {
    skipWs();
    const ch = rawText[pos];
    if (ch === '{') {
      pos += 1;
      skipWs();
      const seen = new Set<string>();
      if (rawText[pos] === '}') {
        pos += 1;
        return;
      }
      while (pos < rawText.length) {
        skipWs();
        const key = readString();
        const keyPath = joinKeyPath(path, key);
        if (seen.has(key)) {
          duplicates.push(keyPath);
        } else {
          seen.add(key);
        }
        skipWs();
        pos += 1; // ':'
        scanValue(keyPath);
        skipWs();
        if (rawText[pos] === ',') {
          pos += 1;
        } else {
          pos += 1; // '}'
          return;
        }
      }
    } else if (ch === '[') {
      pos += 1;
      skipWs();
      if (rawText[pos] === ']') {
        pos += 1;
        return;
      }
      let index = 0;
      while (pos < rawText.length) {
        scanValue(`${path}[${index}]`);
        index += 1;
        skipWs();
        if (rawText[pos] === ',') {
          pos += 1;
        } else {
          pos += 1; // ']'
          return;
        }
      }
    } else if (ch === '"') {
      readString();
    } else {
      while (pos < rawText.length) {
        const cur = rawText[pos];
        if (
          cur === ',' || cur === ']' || cur === '}'
          || cur === ' ' || cur === '\t' || cur === '\r' || cur === '\n'
        ) {
          break;
        }
        pos += 1;
      }
    }
  }

  scanValue('');
  return duplicates;
}

export function validateDataDirectory(dataDir: string, todayUtc = todayUtcDate()): string[] {
  const problems: string[] = [];
  const entries: DiscoveredEntry[] = [];
  collectEntries(dataDir, '', entries);

  for (const entry of entries) {
    if (entry.kind === 'nonRegular') {
      problems.push(`${entry.relPath}: ${entry.detail}`);
      continue;
    }
    if (entry.kind === 'emptyDir') {
      problems.push(
        `${entry.relPath}: unexpected path (expected data/<year>/<jurisdiction>.json for federal or saskatchewan)`,
      );
      continue;
    }

    const { relPath } = entry;
    if (relPath === 'README.md' || relPath === '2025/moving.ts') continue;

    const pathMatch = RATE_FILE_PATH.exec(relPath);
    if (pathMatch === null) {
      problems.push(
        `${relPath}: unexpected path (expected data/<year>/<jurisdiction>.json for federal or saskatchewan)`,
      );
      continue;
    }

    const pathYear = Number(pathMatch[1]);
    const pathJurisdiction = pathMatch[2];
    const fullPath = join(dataDir, relPath);

    const rawText = readFileSync(fullPath, 'utf8');
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawText);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      problems.push(`${relPath}: invalid JSON (${detail})`);
      continue;
    }

    for (const duplicatePath of findDuplicateJsonKeys(rawText)) {
      problems.push(`${relPath}: duplicate JSON key at ${duplicatePath}`);
    }

    let parsed;
    try {
      parsed = parseRateFile(rawJson);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      problems.push(`${relPath}: ${detail}`);
      continue;
    }

    if (parsed.year !== pathYear) {
      problems.push(`${relPath}: year (${parsed.year}) does not match path year (${pathYear})`);
    }
    if (parsed.jurisdiction !== pathJurisdiction) {
      problems.push(
        `${relPath}: jurisdiction (${parsed.jurisdiction}) does not match path jurisdiction (${pathJurisdiction})`,
      );
    }
    for (const [id, value] of Object.entries(parsed.values)) {
      if (value.source.dateChecked > todayUtc) {
        problems.push(
          `${relPath}: values.${id}.source.dateChecked (${value.source.dateChecked}) is later than today (${todayUtc} UTC)`,
        );
      }
    }
  }

  return problems;
}

function withTempDataDir(
  files: Readonly<Record<string, string>>,
  run: (dir: string) => void,
): void {
  const dir = mkdtempSync(join(tmpdir(), 'brighttax-data-'));
  try {
    for (const [relPath, content] of Object.entries(files)) {
      const target = join(dir, relPath);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content, 'utf8');
    }
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function sampleRateFileJson(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify(
    {
      year: 2099,
      jurisdiction: 'federal',
      values: {
        sampleAmount: {
          kind: 'amount',
          description: 'Invented sample amount for fixture test',
          source: {
            url: 'https://www.canada.ca/en/example-form-only',
            form: 'FORM-EXAMPLE',
            location: 'Page 1, line 1',
            dateChecked: '2026-12-22',
          },
          amount: '100.00',
        },
      },
      ...overrides,
    },
    null,
    2,
  );
}

describe('data/ rate files gate', () => {
  test('every real file in data/ is valid and up to date', () => {
    const problems = validateDataDirectory(REPO_DATA_DIR);
    expect(problems, problems.join('\n')).toEqual([]);
  });

  test('every rate is named in a test in this folder that compares it with its form', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const tests = readdirSync(here).filter(name => name.endsWith('.test.ts')).map(name => readFileSync(join(here, name), 'utf8')).join('\n');
    const files = readdirSync(join(REPO_DATA_DIR, '2025'))
      .filter(name => name !== 'moving.ts')
      .map(name => parseRateFile(JSON.parse(readFileSync(join(REPO_DATA_DIR, '2025', name), 'utf8'))));
    expect(files.flatMap(file => Object.keys(file.values)).filter(id => !tests.includes(`'${id}'`))).toEqual([]);
  });

  test('passes for an empty data directory or valid rate files alongside README.md', () => {
    withTempDataDir({}, dir => {
      expect(validateDataDirectory(dir, '2026-12-22')).toEqual([]);
    });

    withTempDataDir(
      {
        'README.md': '# Rate data\n',
        '2099/federal.json': sampleRateFileJson({ year: 2099, jurisdiction: 'federal' }),
        '2099/saskatchewan.json': sampleRateFileJson({ year: 2099, jurisdiction: 'saskatchewan' }),
      },
      dir => {
        expect(validateDataDirectory(dir, '2026-12-22')).toEqual([]);
      },
    );
  });

  test('only the sourced 2025 moving counts file is exempt from rate parsing', () => {
    withTempDataDir({ '2025/moving.ts': 'export const count = 1;', '2025/other.ts': '', '2024/moving.ts': '' }, dir => {
      expect(validateDataDirectory(dir).map(problem => problem.split(':')[0])).toEqual(['2024/moving.ts', '2025/other.ts']);
    });
  });

  test('fails when a value is missing its source', () => {
    const missingSource = JSON.stringify({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        noSource: {
          kind: 'amount',
          description: 'Missing source',
          amount: '50.00',
        },
      },
    });

    withTempDataDir({ '2099/federal.json': missingSource }, dir => {
      const problems = validateDataDirectory(dir, '2026-12-22');
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain('2099/federal.json');
      expect(problems[0]).toContain('values.noSource.source: missing required key');
    });
  });

  test('fails when dateChecked or date is missing', () => {
    const missingDates = JSON.stringify({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        noDateChecked: {
          kind: 'amount',
          description: 'Missing dateChecked',
          source: {
            url: 'https://www.canada.ca/en/example-form-only',
            form: 'FORM-EXAMPLE',
            location: 'Page 1',
          },
          amount: '50.00',
        },
        noDeadlineDate: {
          kind: 'date',
          description: 'Missing date value',
          source: {
            url: 'https://www.canada.ca/en/example-form-only',
            form: 'FORM-EXAMPLE',
            location: 'Page 2',
            dateChecked: '2026-12-22',
          },
        },
      },
    });

    withTempDataDir({ '2099/federal.json': missingDates }, dir => {
      const problems = validateDataDirectory(dir, '2026-12-22');
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain('values.noDateChecked.source.dateChecked: missing required key');
      expect(problems[0]).toContain('values.noDeadlineDate.date: missing required key');
    });
  });

  test('fails for files at unexpected paths', () => {
    withTempDataDir(
      {
        'federal.json': sampleRateFileJson(),
        '2099/ontario.json': sampleRateFileJson(),
        '2099/extra/federal.json': sampleRateFileJson(),
        '2099/notes.txt': 'stray note',
        '2099/README.md': 'nested readme',
      },
      dir => {
        const problems = validateDataDirectory(dir, '2026-12-22');
        expect(problems).toHaveLength(5);
        expect(problems.join('\n')).toContain('federal.json: unexpected path');
        expect(problems.join('\n')).toContain('2099/ontario.json: unexpected path');
        expect(problems.join('\n')).toContain('2099/extra/federal.json: unexpected path');
        expect(problems.join('\n')).toContain('2099/notes.txt: unexpected path');
        expect(problems.join('\n')).toContain('2099/README.md: unexpected path');
      },
    );
  });

  test('fails when year or jurisdiction does not match the file path', () => {
    withTempDataDir(
      {
        '2099/federal.json': sampleRateFileJson({ year: 2098, jurisdiction: 'saskatchewan' }),
      },
      dir => {
        const problems = validateDataDirectory(dir, '2026-12-22');
        expect(problems).toHaveLength(2);
        expect(problems[0]).toContain('year (2098) does not match path year (2099)');
        expect(problems[1]).toContain(
          'jurisdiction (saskatchewan) does not match path jurisdiction (federal)',
        );
      },
    );
  });

  test('fails when dateChecked is later than today (UTC)', () => {
    const futureChecked = JSON.stringify({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        futureItem: {
          kind: 'amount',
          description: 'Checked in the future',
          source: {
            url: 'https://www.canada.ca/en/example-form-only',
            form: 'FORM-EXAMPLE',
            location: 'Page 1',
            dateChecked: '2026-12-23',
          },
          amount: '50.00',
        },
      },
    });

    withTempDataDir({ '2099/federal.json': futureChecked }, dir => {
      const problems = validateDataDirectory(dir, '2026-12-22');
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain('values.futureItem.source.dateChecked (2026-12-23)');
      expect(problems[0]).toContain('later than today (2026-12-22 UTC)');
    });
  });

  test('fails cleanly on malformed JSON', () => {
    withTempDataDir({ '2099/federal.json': '{ not valid json' }, dir => {
      const problems = validateDataDirectory(dir, '2026-12-22');
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain('2099/federal.json: invalid JSON');
    });
  });

  test('fails on duplicate value ids and duplicate nested keys while passing normally formatted files', () => {
    const normallyFormatted = `{
  "year": 2099,
  "jurisdiction": "federal",
  "values": {
    "firstAmount": {
      "kind": "amount",
      "description": "Normally formatted with \\"quotes\\", {braces}, and [brackets]",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "form": "FORM-EXAMPLE",
        "location": "Page 1, line 1",
        "dateChecked": "2026-12-22"
      },
      "amount": "100.00"
    },
    "secondAmount": {
      "kind": "amount",
      "description": "Second distinct value id",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "form": "FORM-EXAMPLE",
        "location": "Page 1, line 2",
        "dateChecked": "2026-12-22"
      },
      "amount": "200.00"
    }
  }
}
`;

    withTempDataDir({ '2099/federal.json': normallyFormatted }, dir => {
      expect(validateDataDirectory(dir, '2026-12-22')).toEqual([]);
    });

    const duplicateValueId = `{
  "year": 2099,
  "jurisdiction": "federal",
  "values": {
    "sameId": {
      "kind": "amount",
      "description": "First entry",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "form": "FORM-EXAMPLE",
        "location": "Page 1, line 1",
        "dateChecked": "2026-12-22"
      },
      "amount": "100.00"
    },
    "sameId": {
      "kind": "amount",
      "description": "Hidden duplicate entry",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "form": "FORM-EXAMPLE",
        "location": "Page 1, line 2",
        "dateChecked": "2026-12-22"
      },
      "amount": "200.00"
    }
  }
}`;

    withTempDataDir({ '2099/federal.json': duplicateValueId }, dir => {
      const problems = validateDataDirectory(dir, '2026-12-22');
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain('2099/federal.json: duplicate JSON key at values.sameId');
    });

    const duplicateNestedKey = `{
  "year": 2099,
  "jurisdiction": "federal",
  "values": {
    "sampleAmount": {
      "kind": "amount",
      "description": "Duplicate nested key inside source",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "url": "https://www.canada.ca/en/second-link",
        "form": "FORM-EXAMPLE",
        "location": "Page 1, line 1",
        "dateChecked": "2026-12-22"
      },
      "amount": "100.00"
    }
  }
}`;

    withTempDataDir({ '2099/federal.json': duplicateNestedKey }, dir => {
      const problems = validateDataDirectory(dir, '2026-12-22');
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain(
        '2099/federal.json: duplicate JSON key at values.sampleAmount.source.url',
      );
    });
  });

  test('ignores only exact .DS_Store files and still rejects similar names', () => {
    withTempDataDir(
      {
        '.DS_Store': 'macOS Finder metadata',
        'README.md': '# Rate data\n',
        '2099/.DS_Store': 'macOS Finder metadata',
        '2099/federal.json': sampleRateFileJson({ year: 2099, jurisdiction: 'federal' }),
      },
      dir => {
        expect(validateDataDirectory(dir, '2026-12-22')).toEqual([]);
      },
    );

    withTempDataDir(
      {
        '.DS_Store.bak': 'not exact name',
        '2099/my.DS_Store': 'not exact name',
      },
      dir => {
        const problems = validateDataDirectory(dir, '2026-12-22');
        expect(problems).toHaveLength(2);
        expect(problems.join('\n')).toContain('.DS_Store.bak: unexpected path');
        expect(problems.join('\n')).toContain('2099/my.DS_Store: unexpected path');
      },
    );
  });

  test('rejects symlinks to files, directories, README.md, and .DS_Store', () => {
    const outsideDir = mkdtempSync(join(tmpdir(), 'brighttax-outside-'));
    try {
      const outsideFile = join(outsideDir, 'federal.json');
      const outsideReadme = join(outsideDir, 'README.md');
      const outsideDsStore = join(outsideDir, 'ds');
      writeFileSync(outsideFile, sampleRateFileJson({ year: 2099, jurisdiction: 'federal' }), 'utf8');
      writeFileSync(outsideReadme, '# External readme\n', 'utf8');
      writeFileSync(outsideDsStore, 'metadata', 'utf8');

      withTempDataDir({}, dir => {
        mkdirSync(join(dir, '2099'), { recursive: true });
        symlinkSync(outsideFile, join(dir, '2099/federal.json'));
        symlinkSync(outsideReadme, join(dir, 'README.md'));
        symlinkSync(outsideDsStore, join(dir, '.DS_Store'));
        symlinkSync(outsideDsStore, join(dir, '2099/.DS_Store'));

        const problems = validateDataDirectory(dir, '2026-12-22');
        expect(problems).toHaveLength(4);
        expect(problems.join('\n')).toContain('.DS_Store: symbolic links are not allowed');
        expect(problems.join('\n')).toContain('2099/.DS_Store: symbolic links are not allowed');
        expect(problems.join('\n')).toContain('2099/federal.json: symbolic links are not allowed');
        expect(problems.join('\n')).toContain('README.md: symbolic links are not allowed');
      });

      withTempDataDir({}, dir => {
        symlinkSync(outsideDir, join(dir, '2099'));
        const problems = validateDataDirectory(dir, '2026-12-22');
        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('2099: symbolic links are not allowed');
      });
    } finally {
      rmSync(outsideDir, { recursive: true, force: true });
    }
  });

  test('the example JSON in data/README.md parses cleanly', () => {
    const readme = readFileSync(join(REPO_DATA_DIR, 'README.md'), 'utf8');
    const match = /```json\n([\s\S]*?)\n```/.exec(readme);
    expect(match?.[1]).toBeDefined();
    const parsed = parseRateFile(JSON.parse(match?.[1] ?? ''));
    expect(Object.keys(parsed.values)).toHaveLength(5);
  });
});
