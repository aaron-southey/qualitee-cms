import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Guards the design tokens in global.css against AA contrast regressions. */
const css = readFileSync('src/styles/global.css', 'utf8');
const block = (selector: string) => {
  const m = css.match(new RegExp(`${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`));
  if (!m) throw new Error(`No ${selector} block`);
  return Object.fromEntries([...m[1]!.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((x) => [x[1]!, x[2]!]));
};
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
};

const PAIRS: [string, string][] = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['text-muted', 'bg'],
  ['text-muted', 'surface-2'],
  ['primary', 'bg'],
  ['primary', 'surface-2'],
  ['primary', 'primary-soft'],
  ['primary-contrast', 'primary'],
  ['accent-contrast', 'accent'],
  ['accent-contrast', 'accent-hover'],
  ['danger', 'surface'],
  ['on-ink-muted', 'ink'],
];

describe.each([':root', '.dark'])('%s tokens meet WCAG AA (4.5:1)', (selector) => {
  const t = block(selector);
  it.each(PAIRS)('%s on %s', (fg, bg) => {
    expect(ratio(t[fg]!, t[bg]!)).toBeGreaterThanOrEqual(4.5);
  });
});
