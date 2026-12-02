import AxeBuilder from '@axe-core/playwright';
import { type Page } from '@playwright/test';
import { expect, test } from './fixtures';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const field = (page: Page, name: string | RegExp) => page.getByRole('textbox', { name });

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  expect(results.violations).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('every field is found by its accessible name', async ({ page }) => {
  // getByRole + name is how a screen reader finds them: a broken label fails here.
  for (const name of ['First name', 'Last name', 'City', 'Postal code', 'Email address']) {
    await expect(field(page, name)).toHaveAttribute('required');
  }
  await expect(field(page, /Message/)).not.toHaveAttribute('required');
  await expect(field(page, /Message/)).toHaveAccessibleName(/Optional/);
});

test('can be filled in and submitted with the keyboard only', async ({ page }) => {
  await page.route(/beeceptor\.com/, (route) => route.fulfill({ status: 200, body: 'ok' }));
  await page.keyboard.press('Tab');
  await expect(field(page, 'First name')).toBeFocused();
  await page.keyboard.type('Matti');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Meikäläinen');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Helsinki');
  await page.keyboard.press('Tab');
  await page.keyboard.type('00100');
  await page.keyboard.press('Tab');
  await page.keyboard.type('matti@example.com');
  await page.keyboard.press('Tab');
  await expect(field(page, /Message/)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Send' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Thank you!' })).toBeVisible();
});

test('an invalid submit focuses the error summary, its links lead to the fields, and it passes axe', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Send' }).click();

  const summary = page.locator('.error-summary');
  await expect(summary).toBeFocused();
  await expect(summary.getByRole('heading', { name: 'There is a problem' })).toBeVisible();
  await expect(summary.getByRole('link')).toHaveCount(5);

  await summary.getByRole('link', { name: 'Enter your first name' }).click();
  const firstName = field(page, 'First name');
  await expect(firstName).toBeFocused();
  await expect(firstName).toHaveAttribute('aria-invalid', 'true');
  await expect(firstName).toHaveAccessibleDescription('Enter your first name');
  await expect(field(page, 'Postal code')).toHaveAccessibleDescription(
    /5 digits, for example 00100.*Enter your postal code/,
  );

  await expectNoAxeViolations(page);
});

test('format errors appear after Send, not on leaving the field, and say how to fix it', async ({
  page,
}) => {
  const postalCode = field(page, 'Postal code');
  await postalCode.fill('0010');
  await postalCode.blur();
  await expect(postalCode).not.toHaveAttribute('aria-invalid');

  await page.getByRole('button', { name: 'Send' }).click();
  await expect(postalCode).toHaveAccessibleDescription(/Postal code must be 5 digits/);

  await postalCode.fill('00100');
  await expect(postalCode).not.toHaveAttribute('aria-invalid');
});

// 2.5.8 Target size (minimum): at least 24 × 24 CSS px for everything clickable.
test('every interactive element is at least 24 × 24 px', async ({ page }) => {
  const targets = page.locator('input, textarea, button');
  for (const target of await targets.all()) {
    const box = await target.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(24);
    expect(box?.height).toBeGreaterThanOrEqual(24);
  }
});

// 2.4.11 Focus not obscured: the focused summary, and then the field its link leads to, are fully
// inside the viewport.
test('the summary and the field focused after an invalid submit are not hidden', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await field(page, 'First name').fill('Matti');
  await field(page, 'Last name').fill('Meikäläinen');
  await field(page, 'City').fill('Helsinki');
  await field(page, 'Postal code').fill('00100');
  await page.getByRole('button', { name: 'Send' }).click();

  const summary = page.locator('.error-summary');
  await expect(summary).toBeFocused();
  await expect(summary).toBeInViewport({ ratio: 1 });

  await summary.getByRole('link').click();
  const email = field(page, 'Email address');
  await expect(email).toBeFocused();
  await expect(email).toBeInViewport({ ratio: 1 });
});

test('a very long email address does not cause horizontal scrolling at 320 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const email = field(page, 'Email address');
  await email.fill(`${'a'.repeat(240)}@example.com`);
  await email.blur();
  await page.getByRole('button', { name: 'Send' }).click();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
