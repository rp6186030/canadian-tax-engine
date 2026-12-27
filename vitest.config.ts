import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Chrome runs alongside Vitest in CI. Full return comparisons can take over five seconds under load.
    testTimeout: 20000,
    include: ['tests/**/*.test.ts', 'ui/app/tests/**/*.test.ts'],
    environment: 'node',
  },
});
