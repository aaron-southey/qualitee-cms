import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// One URL per page template.
const TEMPLATES = [
  '/',
  '/services',
  '/services/test-automation',
  '/how-we-work',
  '/about',
  '/case-studies',
  '/case-studies/fintech-regression-from-days-to-minutes',
  '/insights',
  '/insights/reviewing-ai-generated-tests',
  '/insights/tags/accessibility',
  '/faq',
  '/contact',
  '/legal/privacy',
  '/does-not-exist',
];

for (const scheme of ['light', 'dark'] as const) {
  for (const path of TEMPLATES) {
    test(`${path} has no WCAG 2.2 AA violations (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      const summary = results.violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
      );
      expect(summary).toEqual([]);
    });
  }
}
