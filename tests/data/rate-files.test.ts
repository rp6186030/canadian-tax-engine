import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

function collectEntries(currentDir: string, prefix: string, out: string[]): void {
  const entries = readdirSync(currentDir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  if (entries.length === 0 && prefix !== '') {
    out.push(`${prefix}/`);
    return;
  }
  for (const entry of entries) {
    const relPath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    const fullPath = join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectEntries(fullPath, relPath, out);
    } else {
      out.push(relPath);
    }
  }
}

export function validateDataDirectory(dataDir: string, todayUtc = todayUtcDate()): string[] {
  const problems: string[] = [];
  const entries: string[] = [];
  collectEntries(dataDir, '', entries);

  for (const relPath of entries) {
    if (relPath === 'README.md') continue;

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

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(readFileSync(fullPath, 'utf8'));
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      problems.push(`${relPath}: invalid JSON (${detail})`);
      continue;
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

  test('the example JSON in data/README.md parses cleanly', () => {
    const readme = readFileSync(join(REPO_DATA_DIR, 'README.md'), 'utf8');
    const match = /```json\n([\s\S]*?)\n```/.exec(readme);
    expect(match?.[1]).toBeDefined();
    const parsed = parseRateFile(JSON.parse(match?.[1] ?? ''));
    expect(Object.keys(parsed.values)).toHaveLength(5);
  });
});
