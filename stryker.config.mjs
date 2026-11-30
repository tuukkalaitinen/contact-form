// Mutation testing: Stryker changes the code (`{5}` -> `{4}`, drops a `trim()`, flips a
// condition) and reruns the tests. A surviving mutant points to a missing test. Scoped to the
// pure validation and mapping logic, where the security rules live.
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.mutation.config.ts' },
  checkers: ['typescript'],
  tsconfigFile: 'tsconfig.app.json',
  mutate: [
    'src/app/features/*/{util,data}/**/*.ts',
    '!src/app/features/*/{util,data}/**/*.spec.ts',
    '!src/app/features/*/{util,data}/**/index.ts',
    '!src/app/features/*/data/contact-api.ts',
    '!src/app/features/*/data/contact-api-url.ts',
  ],
  coverageAnalysis: 'perTest',
  incremental: true,
  incrementalFile: 'reports/mutation/stryker-incremental.json',
  reporters: ['clear-text', 'progress', 'html'],
  htmlReporter: { fileName: 'reports/mutation/index.html' },
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: '.stryker-tmp',
};

export default config;
