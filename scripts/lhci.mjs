// Runs Lighthouse CI with Playwright's Chromium, so no separate Chrome install is needed
// (WSL and CI images usually have none). Reports stay on disk: upload target is "filesystem".
import { spawnSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import process from 'node:process';
import { chromium } from '@playwright/test';

const result = spawnSync('npx', ['lhci', 'autorun'], {
  stdio: 'inherit',
  env: { ...process.env, CHROME_PATH: chromium.executablePath() },
});

// On WSL, chrome-launcher assumes Windows Chrome and creates its temp profile under a Windows
// path ("C:\Users\...\lighthouse.xxxx"), which Linux turns into a folder in the project root.
for (const entry of readdirSync('.')) {
  if (entry.startsWith('C:\\')) {
    rmSync(entry, { recursive: true, force: true });
  }
}

process.exit(result.status ?? 1);
