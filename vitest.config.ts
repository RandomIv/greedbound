import { defineConfig } from 'vitest/config';

// Unit, system, data and property-based tests run in Node, without a browser.
// The Playwright smoke test (tests/e2e) is separate: `npm run test:e2e`.
export default defineConfig({
  test: {
    include: ['tests/{unit,systems,data,props}/**/*.test.ts'],
    environment: 'node',
  },
});
