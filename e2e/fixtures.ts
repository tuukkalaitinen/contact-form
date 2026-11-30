import { test as base, expect } from '@playwright/test';

/**
 * The real endpoint is a free Beeceptor mock: its console is public and its daily quota is small.
 * Every test gets this catch-all route, so a request that a test forgot to mock is aborted and
 * fails the test instead of reaching the real service. Routes a test adds itself take priority.
 */
export const test = base.extend<{ blockRealApi: undefined }>({
  blockRealApi: [
    async ({ page }, use) => {
      const unmocked: string[] = [];
      await page.route(/beeceptor\.com/, async (route) => {
        unmocked.push(`${route.request().method()} ${route.request().url()}`);
        await route.abort();
      });
      await use(undefined);
      expect(unmocked, 'requests to the real API must be mocked').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
