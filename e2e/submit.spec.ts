import AxeBuilder from '@axe-core/playwright';
import { type Page, type Route } from '@playwright/test';
import { expect, test } from './fixtures';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const API = /formsubmituiassignment\.free\.beeceptor\.com/;

/** Beeceptor's real reply today, captured on 30.11. */
const BEECEPTOR_DEFAULT =
  'Hey ya! Great to see you here. Btw, nothing is configured for this request path. Create a rule and start building a mock API.';

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  expect(results.violations).toEqual([]);
}

async function fillValid(page: Page): Promise<void> {
  await page.getByRole('textbox', { name: 'First name' }).fill('  Matti ');
  await page.getByRole('textbox', { name: 'Last name' }).fill('Meikäläinen');
  await page.getByRole('textbox', { name: 'City' }).fill('Helsinki');
  await page.getByRole('textbox', { name: 'Postal code' }).fill('00100');
  await page.getByRole('textbox', { name: 'Email address' }).fill('matti@example.com');
  await page.getByRole('textbox', { name: /Message/ }).fill('Hello');
}

const send = (page: Page) => page.getByRole('button', { name: 'Send' }).click();

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('success: posts clean JSON, accepts the 200 text/plain reply, focuses the confirmation', async ({
  page,
}) => {
  const bodies: unknown[] = [];
  await page.route(API, async (route: Route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: 'text/plain', body: BEECEPTOR_DEFAULT });
  });

  await fillValid(page);
  await send(page);

  const panel = page.locator('.success');
  await expect(panel).toBeFocused();
  await expect(panel).toContainText('Your message has been sent');
  await expect(page.getByRole('textbox', { name: 'First name' })).toHaveValue('');
  expect(bodies).toEqual([
    {
      firstName: 'Matti',
      lastName: 'Meikäläinen',
      city: 'Helsinki',
      postalCode: '00100',
      email: 'matti@example.com',
      message: 'Hello',
    },
  ]);
  await expectNoAxeViolations(page);
});

test('server field errors appear in the focused summary and on the field', async ({ page }) => {
  await page.route(API, (route) =>
    route.fulfill({
      status: 422,
      contentType: 'application/json',
      body: JSON.stringify({ errors: { email: 'This address is not accepted' } }),
    }),
  );

  await fillValid(page);
  await send(page);

  const summary = page.locator('.error-summary');
  await expect(summary).toBeFocused();
  await expect(summary.getByRole('link', { name: 'This address is not accepted' })).toBeVisible();

  const email = page.getByRole('textbox', { name: 'Email address' });
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription(/This address is not accepted/);
  await expectNoAxeViolations(page);
});

test('a server error shows the alert, keeps the input and keeps focus on Send', async ({
  page,
}) => {
  await page.route(API, (route) => route.fulfill({ status: 500, body: 'Internal error' }));

  await fillValid(page);
  await send(page);

  await expect(page.getByRole('alert')).toHaveText(/Something went wrong on our side/);
  await expect(page.getByRole('button', { name: 'Send' })).toBeFocused();
  await expect(page.getByRole('textbox', { name: 'City' })).toHaveValue('Helsinki');
  await expectNoAxeViolations(page);
});

test('a network failure shows the connection alert', async ({ page }) => {
  await page.route(API, (route) => route.abort('internetdisconnected'));

  await fillValid(page);
  await send(page);

  await expect(page.getByRole('alert')).toHaveText(/Could not reach the service/);
});

test('a second click while sending does not send twice', async ({ page }) => {
  let requests = 0;
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(API, async (route) => {
    requests++;
    await released;
    await route.fulfill({ status: 200, body: 'ok' });
  });

  await fillValid(page);
  await send(page);
  await expect(page.getByRole('button', { name: 'Sending…' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  // force: Playwright waits for aria-disabled elements to become enabled; a person doesn't.
  await page.getByRole('button', { name: 'Sending…' }).click({ force: true });
  release();

  await expect(page.locator('.success')).toBeVisible();
  expect(requests).toBe(1);
});
