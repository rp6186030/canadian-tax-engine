import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

test('BigInt arithmetic preserves integers beyond Number precision', () => {
  expect(9_007_199_254_740_992n + 1n).toBe(9_007_199_254_740_993n);
});

test("engine files cannot bypass browser typechecking", () => {
  function inspect(folder: string): void {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) { inspect(path); continue; }
      if (entry.name === ".DS_Store") continue;
      expect(entry.name.endsWith(".ts") || ["README.md", "tsconfig.json"].includes(entry.name), path).toBe(true);
      if (entry.name.endsWith(".ts")) expect(readFileSync(path, "utf8"), path).not.toMatch(/\/\/\/\s*<reference|@ts-(?:ignore|nocheck|expect-error)/);
    }
  }
  inspect("engine");
});
