import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test('page has a title, an h1 and a form named by it, with no axe violations', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Contact us');
  await expect(page.getByRole('heading', { level: 1, name: 'Contact us' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Contact us' })).toBeAttached();

  const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  expect(results.violations).toEqual([]);
});

// 1.4.10 Reflow: 320 CSS px wide (= 400 % zoom on a 1280 px screen) with no horizontal scrolling.
test('reflows at 320 px without horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

// 1.4.12 Text spacing: content still fits when users override spacing.
test('survives WCAG text-spacing overrides without horizontal scrolling', async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({
    content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important; } p { margin-block-end: 2em !important; }`,
  });
  await page.setViewportSize({ width: 320, height: 640 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
