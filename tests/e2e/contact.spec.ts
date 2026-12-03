import { expect, test, type Page } from '@playwright/test';

async function fillValid(page: Page) {
  await page.getByLabel('Name').fill('Ada Lovelace');
  await page.getByLabel('Work email').fill('ada@example.com');
  await page.getByLabel('Company').fill('Analytical Engines');
  await page.getByLabel('Service of interest').selectOption('Strategic QA consultancy');
  await page.getByLabel('How can we help?').fill('We would like a workshop on Playwright for our team.');
  await page.getByLabel(/I agree/).check();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/contact');
  await expect(page.locator('form[data-hydrated]')).toBeVisible();
});

test('shows inline errors and focuses the first invalid field', async ({ page }) => {
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByTestId('contact-error')).toContainText('Please fix 6 fields');
  await expect(page.getByLabel('Name')).toBeFocused();
  await expect(page.getByLabel('Name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Please enter your name')).toBeVisible();
  await expect(page.getByText('Please agree to the privacy policy so we can reply')).toBeVisible();
});

test('validates email format on blur and clears the error when fixed', async ({ page }) => {
  const email = page.getByLabel('Work email');
  await email.fill('not-an-email');
  await email.blur();
  await expect(page.getByText('Please enter a valid email address')).toBeVisible();
  await email.fill('ada@example.com');
  await expect(page.getByText('Please enter a valid email address')).toBeHidden();
});

test('preselects the service from the query string', async ({ page }) => {
  await page.goto('/contact?service=ai-product-assurance');
  await expect(page.locator('form[data-hydrated]')).toBeVisible();
  await expect(page.getByLabel('Service of interest')).toHaveValue('AI product assurance');
});

test('an offer link pre-fills the service and message', async ({ page }) => {
  await page.goto('/services');
  await page.getByRole('link', { name: 'Ask about this offer: Automation rescue' }).click();
  await expect(page).toHaveURL(/\/contact\?offer=automation-rescue$/);
  await expect(page.locator('form[data-hydrated]')).toBeVisible();
  await expect(page.getByLabel('Service of interest')).toHaveValue(
    'Automation architecture and implementation',
  );
  await expect(page.getByLabel('How can we help?')).toHaveValue(/Automation rescue/);
});

test('an engagement link pre-fills the service and message', async ({ page }) => {
  await page.goto('/pricing');
  await page.getByRole('link', { name: 'Ask about this engagement: Automation pilot' }).click();
  await expect(page).toHaveURL(/\/contact\?engagement=automation-pilot$/);
  await expect(page.locator('form[data-hydrated]')).toBeVisible();
  await expect(page.getByLabel('Service of interest')).toHaveValue(
    'Automation architecture and implementation',
  );
  await expect(page.getByLabel('How can we help?')).toHaveValue(/Automation pilot/);
});

test('keeps what was typed after a reload', async ({ page }) => {
  await page.getByLabel('Name').fill('Ada Lovelace');
  await page.getByLabel('How can we help?').fill('Draft message that must survive a reload.');
  await page.reload();
  await expect(page.locator('form[data-hydrated]')).toBeVisible();
  await expect(page.getByLabel('Name')).toHaveValue('Ada Lovelace');
  await expect(page.getByLabel('How can we help?')).toHaveValue('Draft message that must survive a reload.');
});

test('shows a server error and keeps the form data', async ({ page }) => {
  await page.route('**/_actions/contact**', (route) =>
    route.fulfill({
      status: 429,
      contentType: 'application/json',
      body: JSON.stringify({
        type: 'AstroActionError',
        code: 'TOO_MANY_REQUESTS',
        status: 429,
        message: 'Too many messages from your network.',
      }),
    }),
  );
  await fillValid(page);
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByTestId('contact-error')).toContainText('Too many messages');
  await expect(page.getByLabel('Name')).toHaveValue('Ada Lovelace');
  await expect(page.getByLabel('How can we help?')).toHaveValue(/workshop on Playwright/);
});

test('in setup mode, submitting saves the enquiry and shows a thank-you pop-up', async ({ page }) => {
  // The site ships in setup mode (Site settings), so the real server takes this path.
  await fillValid(page);
  await page.getByRole('button', { name: 'Send message' }).click();
  const dialog = page.getByRole('dialog', { name: /Thank you, Ada/ });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(/setup/i);
  const close = dialog.getByRole('button', { name: 'Got it' });
  await expect(close).toBeFocused();
  await close.click();
  await expect(dialog).toBeHidden();
  const success = page.getByTestId('contact-success');
  await expect(success).toContainText('Thanks, Ada. We have your details.');
  await expect(success).not.toContainText('sent a copy');
  await expect(page.getByRole('heading', { name: /Thanks, Ada/ })).toBeFocused();
});

test('the setup pop-up closes with Escape', async ({ page }) => {
  await fillValid(page);
  await page.getByRole('button', { name: 'Send message' }).click();
  const dialog = page.getByRole('dialog', { name: /Thank you, Ada/ });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: /Thanks, Ada/ })).toBeFocused();
});

test('outside setup mode, success confirms the emailed copy and shows no pop-up', async ({ page }) => {
  // Astro serialises action results with devalue: this is { ok: true, setupMode: false, copySent: true }.
  await page.route('**/_actions/contact**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json+devalue',
      body: '[{"ok":1,"setupMode":2,"copySent":1,"saved":1},true,false]',
    }),
  );
  await fillValid(page);
  await page.getByRole('button', { name: 'Send message' }).click();
  const success = page.getByTestId('contact-success');
  await expect(success).toContainText('Thanks, Ada. Your message is on its way.');
  await expect(success).toContainText('ada@example.com');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Thanks, Ada/ })).toBeFocused();
});

test('in setup mode with nowhere to save, a pop-up points to LinkedIn and the form keeps the message', async ({
  page,
}) => {
  // { ok: true, setupMode: true, copySent: false, saved: false }, as sent before the enquiry store is connected.
  await page.route('**/_actions/contact**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json+devalue',
      body: '[{"ok":1,"setupMode":1,"copySent":2,"saved":2},true,false]',
    }),
  );
  await fillValid(page);
  await page.getByRole('button', { name: 'Send message' }).click();
  const dialog = page.getByRole('dialog', { name: 'Thank you, Ada' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('has not been sent');
  await expect(dialog.getByRole('link', { name: /Message us on LinkedIn/ })).toHaveAttribute(
    'href',
    /linkedin\.com/,
  );
  await expect(page.getByTestId('contact-error')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByLabel('How can we help?')).toHaveValue(
    'We would like a workshop on Playwright for our team.',
  );
  await expect(page.getByTestId('contact-success')).toHaveCount(0);
});

test('server rejects invalid input even if the client is bypassed', async ({ request }) => {
  const res = await request.post('/_actions/contact', {
    data: { name: '', email: 'bad', consent: false },
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  });
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.type).toBe('AstroActionInputError');
});
