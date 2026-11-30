import AxeBuilder from '@axe-core/playwright';
import { type Page } from '@playwright/test';
import { expect, test } from './fixtures';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Horizontal scrolling of the page. */
const pageOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/**
 * Elements sticking out of the card. The card clips its content (overflow: hidden, for the
 * rounded corners), so overflow inside it never shows up as page scrolling: it is cut off.
 */
const clippedInCard = (page: Page) =>
  page.evaluate(() => {
    const card = document.querySelector('.card');
    if (!card) {
      return ['no .card found'];
    }
    const { left, right } = card.getBoundingClientRect();
    return [...card.querySelectorAll('*')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.left < left - 0.5 || r.right > right + 0.5);
      })
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
  });

async function expectReflows(page: Page): Promise<void> {
  expect(await pageOverflow(page)).toBe(0);
  expect(await clippedInCard(page)).toEqual([]);
}

test('page has a title, an h1 and a form named by it, with no axe violations', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Contact us');
  await expect(page.getByRole('heading', { level: 1, name: 'Contact us' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Contact us' })).toBeAttached();

  const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  expect(results.violations).toEqual([]);
});

// 1.4.10 Reflow: 320 CSS px wide (= 400 % zoom on a 1280 px screen) with no horizontal scrolling.
test('reflows at 320 px: no scrolling, nothing clipped', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expectReflows(page);
});

// 1.4.12 Text spacing: content still fits when users override spacing.
test('survives WCAG text-spacing overrides at 320 px', async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({
    content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important; } p { margin-block-end: 2em !important; }`,
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await expectReflows(page);
});

// Found on a real Android phone (Chrome, text scaling 200 %): the email hint and input were cut off
// at the card's edge. Doubling the root font size reproduces what text scaling does.
test('200 % text on a 320 px screen: nothing clipped, also with errors showing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await expectReflows(page);

  await page.getByRole('button', { name: 'Send' }).click();
  await expectReflows(page);
});
