import { expect, test } from '@playwright/test';

const PAGES = [
  { link: 'Services', path: '/services', heading: /quality engineering services/i },
  { link: 'How we work', path: '/how-we-work', heading: /clear process/i },
  { link: 'Pricing', path: '/pricing', heading: /fixed prices/i },
  { link: 'Insights', path: '/insights', heading: /software quality/i },
  { link: 'About', path: '/about', heading: /expert judgement/i },
];

test('home page has a single h1 and primary CTA', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page).toHaveTitle(/QUALITEE/);
  await expect(page.getByRole('link', { name: 'Book a free consultation' }).first()).toHaveAttribute(
    'href',
    '/contact',
  );
});

for (const p of PAGES) {
  test(`main navigation reaches ${p.link}`, async ({ page, isMobile }) => {
    await page.goto('/');
    if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
    await page
      .getByRole('navigation', { name: 'Main' })
      .filter({ visible: true })
      .getByRole('link', { name: p.link })
      .click();
    await expect(page).toHaveURL(new RegExp(`${p.path}/?$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.heading);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${p.path}$`));
  });
}

test('mobile menu toggles with aria-expanded and closes on Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Open menu' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test('skip link moves focus to main content', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard test on desktop');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('service cards link to detail pages with breadcrumbs', async ({ page }) => {
  await page.goto('/services');
  await page.getByRole('link', { name: 'Fractional Head of Quality' }).click();
  await expect(page).toHaveURL(/\/services\/fractional-head-of-quality$/);
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Services');
});

test('services index lists all seven quality engineering capabilities', async ({ page }) => {
  await page.goto('/services');
  await expect(page.locator('[data-services] article')).toHaveCount(7);
});

test('services index shows the fixed-price offers', async ({ page }) => {
  await page.goto('/services');
  await expect(page.locator('#offers article')).toHaveCount(5);
  await expect(page.locator('#offer-automation-rescue')).toContainText('Fixed price from');
});

test('pricing lists the engagement ladder with explicit scope', async ({ page }) => {
  await page.goto('/pricing');
  await expect(page.locator('[data-engagements] article')).toHaveCount(6);
  const healthCheck = page.locator('#qa-health-check');
  await expect(healthCheck).toContainText('Fixed price from');
  await healthCheck.getByText("What's included, and what's not").click();
  await expect(healthCheck.getByText('Not included')).toBeVisible();
  const transformation = page.locator('#quality-transformation');
  await expect(transformation).toContainText('Contact us for pricing');
  await expect(transformation).toContainText('6–12 months');
  await expect(transformation.getByRole('link', { name: /Ask about this/ })).toHaveAttribute(
    'href',
    '/contact?engagement=quality-transformation',
  );
  // The customer journey (on How we work) links each step to the engagement that delivers it.
  await page.goto('/how-we-work');
  await expect(page.locator('[data-journey] li')).toHaveCount(5);
  await page.locator('[data-journey]').getByRole('link', { name: 'Automation pilot' }).click();
  await expect(page).toHaveURL(/\/pricing#automation-pilot$/);
});

test('how we work explains each AI workflow and its control', async ({ page }) => {
  await page.goto('/how-we-work');
  const workflows = page.locator('[data-ai-workflows] > li');
  expect(await workflows.count()).toBeGreaterThanOrEqual(3);
  await expect(workflows.first()).toContainText('Control');
});

test('theme toggle switches and persists dark mode', async ({ page, isMobile }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  // On phones the theme toggle lives in the menu to keep the header uncluttered.
  if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Use dark theme' }).filter({ visible: true }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('unknown routes show the custom 404', async ({ page }) => {
  const res = await page.goto('/does-not-exist');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/didn't pass the test/);
});

test('RSS, sitemap and robots are served', async ({ request }) => {
  expect((await request.get('/rss.xml')).ok()).toBe(true);
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Sitemap:');
  expect(robots).toContain('Disallow: /keystatic');
});

test('case studies stay out of navigation until one exists', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Case studies' }),
  ).toHaveCount(0);
  await page.goto('/case-studies');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

for (const width of [320, 375, 768]) {
  test(`header fits at ${width}px with a visible CTA and menu button`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const header = page.locator('header').first();
    const cta = header
      .getByRole('link', { name: /Book a (call|free consultation)/ })
      .filter({ visible: true });
    const menu = header.getByRole('button', { name: 'Open menu' });
    await expect(cta).toHaveCount(1);
    await expect(menu).toBeVisible();
    // Nothing in the header may spill past the viewport, and the CTA must stay on one line.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const menuBox = (await menu.boundingBox())!;
    expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(width);
    expect((await cta.boundingBox())!.height).toBeLessThan(56);
  });
}
