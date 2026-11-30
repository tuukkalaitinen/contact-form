// Checks the colour tokens in src/styles/tokens.css against WCAG 2.2 contrast minimums:
// 4.5:1 for text (1.4.3), 3:1 for control borders and focus indicators (1.4.11).
// Exits non-zero if any pair fails, so `npm run check` fails too.
import { readFileSync } from 'node:fs';

const TEXT = 4.5;
const NON_TEXT = 3;

/** [foreground token, background token, minimum ratio, what the pair is] */
const PAIRS = [
  ['--color-text', '--color-surface', TEXT, 'body text'],
  ['--color-text', '--color-band', TEXT, 'info band text'],
  ['--color-text-muted', '--color-surface', TEXT, 'hints, Optional marker'],
  ['--color-text-muted', '--color-band', TEXT, 'muted text on the band'],
  ['--color-on-header', '--color-header', TEXT, 'card title'],
  ['--color-on-primary', '--color-primary', TEXT, 'button label'],
  ['--color-on-primary', '--color-primary-hover', TEXT, 'button label, hover'],
  ['--color-error', '--color-surface', TEXT, 'field error text'],
  ['--color-error', '--color-error-surface', TEXT, 'alert text'],
  ['--color-text', '--color-error-surface', TEXT, 'body text in the alert'],
  ['--color-success', '--color-surface', TEXT, 'success text'],
  ['--color-success', '--color-success-surface', TEXT, 'success panel text'],
  ['--color-text', '--color-success-surface', TEXT, 'body text in the success panel'],
  ['--color-border', '--color-surface', NON_TEXT, 'input border'],
  ['--color-error', '--color-surface', NON_TEXT, 'invalid input border'],
  ['--color-focus', '--color-surface', NON_TEXT, 'focus ring'],
  ['--color-focus', '--color-page', NON_TEXT, 'focus ring outside the card'],
];

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const tokens = new Map(
  [...css.matchAll(/(--color-[\w-]+):\s*(#[0-9a-f]{3,6})\b/gi)].map(([, name, hex]) => [name, hex]),
);

function luminance(hex) {
  const full = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

let failed = 0;
for (const [fg, bg, min, label] of PAIRS) {
  const [fgHex, bgHex] = [tokens.get(fg), tokens.get(bg)];
  if (!fgHex || !bgHex) {
    console.error(`✗ ${label}: token ${fgHex ? bg : fg} not found in tokens.css`);
    failed++;
    continue;
  }
  const value = ratio(fgHex, bgHex);
  const ok = value >= min;
  if (!ok) {
    failed++;
  }
  const line = `${ok ? '✓' : '✗'} ${value.toFixed(2).padStart(5)}:1 (min ${min}:1)  ${label}  ${fg} on ${bg}`;
  if (ok) {
    console.log(line);
  } else {
    console.error(line);
  }
}

if (failed > 0) {
  console.error(`\n${failed} contrast check(s) failed.`);
  process.exit(1);
}
