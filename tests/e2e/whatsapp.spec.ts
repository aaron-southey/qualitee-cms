import { expect, test } from '@playwright/test';

const WA = /^https:\/\/wa\.me\/[1-9]\d{6,14}\?text=[^&\s]+$/;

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
