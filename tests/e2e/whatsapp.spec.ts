import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const WA = /^https:\/\/wa\.me\/[1-9]\d{6,14}\?text=[^&\s]+$/;

// WhatsApp is optional: it is hidden site-wide while Site settings has no number. Each test below checks
// whichever state the content is in, so the suite stays meaningful before and after a number is added.
const settings = readFileSync(new URL('../../src/content/singletons/settings.yaml', import.meta.url), 'utf8');
const configured = /^whatsappNumber:\s*'?\+\d/m.test(settings);

test('WhatsApp is hidden everywhere while no number is set', async ({ page }) => {
  test.skip(configured, 'a WhatsApp number is set; the tests below cover it');
  for (const path of ['/', '/services', '/contact', '/legal/privacy']) {
    await page.goto(path);
    await expect(page.locator('[data-whatsapp]')).toHaveCount(0);
    await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
  }
  await page.goto('/legal/privacy');
  await expect(page.getByRole('heading', { name: 'WhatsApp' })).toHaveCount(0);
});

test.describe('with a WhatsApp number set', () => {
  test.skip(!configured, 'no WhatsApp number set; WhatsApp is hidden');

  test('floating WhatsApp button has a valid wa.me link and accessible label', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('[data-whatsapp="floating"] a');
    await expect(link).toBeVisible();
    const href = (await link.getAttribute('href'))!;
    expect(href).toMatch(WA);
    const text = new URL(href).searchParams.get('text');
    expect(text?.length).toBeGreaterThan(5);
    await expect(link).toHaveAttribute('aria-label', /WhatsApp/);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  });

  test('WhatsApp link appears on every page template, footer and contact page', async ({ page }) => {
    for (const path of ['/', '/services', '/insights', '/faq', '/legal/privacy']) {
      await page.goto(path);
      await expect(page.locator('[data-whatsapp="floating"] a')).toHaveAttribute('href', WA);
    }
    await page.goto('/contact');
    const floating = await page.locator('[data-whatsapp="floating"] a').getAttribute('href');
    await expect(page.locator('[data-whatsapp="inline"] a')).toHaveAttribute('href', floating!);
    await expect(page.locator('[data-whatsapp="footer"] a')).toHaveAttribute('href', floating!);
    await expect(page.locator('[data-whatsapp="inline"]')).toContainText(/Mon/);
  });

  test('WhatsApp button is hidden when printing', async ({ page }) => {
    await page.goto('/');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-whatsapp="floating"]')).toBeHidden();
  });
});
