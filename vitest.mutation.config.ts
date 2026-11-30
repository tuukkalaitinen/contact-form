import { defineConfig } from 'vitest/config';

/**
 * Plain Vitest (no Angular builder) for Stryker mutation testing. Only the pure-TypeScript
 * specs run here: validators, normalisation, schemas and mappers. The same specs also run in
 * `ng test`. Components are left out: see the README.
 */
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/app/features/*/{util,data}/**/*.spec.ts'],
    exclude: ['src/app/features/*/data/contact-api.spec.ts'],
  },
});
