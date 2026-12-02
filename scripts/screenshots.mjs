// Regenerates the README screenshots in docs/screenshots from a fresh dev server on its own port,
// so they always show the current code (a long-running `npm start` can be stale, for example after
// a change to angular.json). Fake data only: the endpoint is intercepted in the browser, so nothing
// is sent. Uses process groups to stop the server, so it runs on Linux, macOS and WSL.
/* global document, window -- used only inside page.evaluate(), which runs in the browser */
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const PORT = 4300;
const BASE = `http://localhost:${PORT}/`;
const OUT = 'docs/screenshots';
const FONT = '16px "Atkinson Hyperlegible Next Variable"';

const server = spawn('npx', ['ng', 'serve', '--port', String(PORT)], {
  stdio: 'ignore',
  detached: true, // its own process group, so npx and ng serve stop together
});

try {
  await waitForServer();
  await takeScreenshots();
  console.log(`Screenshots written to ${OUT}/`);
} finally {
  process.kill(-server.pid);
}

async function waitForServer() {
  for (let second = 0; second < 120; second++) {
    try {
      if ((await fetch(BASE)).ok) {
        return;
      }
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`No dev server on ${BASE} after 120 s`);
}

async function takeScreenshots() {
  const browser = await chromium.launch();
  try {
    let page = await open(browser, 1280, 1100);
    await page.screenshot({ path: `${OUT}/desktop-empty.png` });
    await page.close();

    page = await open(browser, 1280, 1100);
    await submitInvalid(page);
    await page.screenshot({ path: `${OUT}/desktop-errors.png`, fullPage: true });
    await page.close();

    page = await open(browser, 360, 800);
    await submitInvalid(page);
    await page.screenshot({ path: `${OUT}/mobile-errors.png`, fullPage: true });
    await page.close();

    page = await open(browser, 360, 800);
    await submitValid(page);
    await page.screenshot({ path: `${OUT}/mobile-success.png` });
    await page.close();
  } finally {
    await browser.close();
  }
}

async function open(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.route(/beeceptor\.com/, (route) => route.fulfill({ status: 200, body: 'ok' }));
  await page.goto(BASE);
  await page.evaluate(() => document.fonts.ready);
  if (!(await page.evaluate((font) => document.fonts.check(font), FONT))) {
    throw new Error('The web font did not load');
  }
  return page;
}

/** The same values as the original screenshots; Send by keyboard, so the summary's focus ring shows. */
async function submitInvalid(page) {
  await page.getByLabel('First name').fill('Matti');
  await page.getByLabel('Postal code').fill('0010');
  await page.getByLabel('Email address').fill('a@b');
  await page.getByRole('button', { name: 'Send' }).focus();
  await page.keyboard.press('Enter');
  await page.locator('.error-summary').waitFor();
  await settle(page);
}

async function submitValid(page) {
  await page.getByLabel('First name').fill('Matti');
  await page.getByLabel('Last name').fill('Meikäläinen');
  await page.getByLabel('City').fill('Helsinki');
  await page.getByLabel('Postal code').fill('00100');
  await page.getByLabel('Email address').fill('matti@example.com');
  await page.getByRole('button', { name: 'Send' }).click();
  await page.getByRole('heading', { name: 'Thank you!' }).waitFor();
  await page.mouse.move(0, 0); // no hover effect where the Send button was
  await settle(page);
}

async function settle(page) {
  await page.waitForTimeout(200);
  await page.evaluate(() => window.scrollTo(0, 0));
}
