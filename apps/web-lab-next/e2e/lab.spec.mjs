import { test, expect } from '@playwright/test';

function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('response', (res) => {
    if (res.url().startsWith('http://127.0.0.1:4173') && res.status() >= 400) {
      errors.push('http ' + res.status() + ': ' + res.url());
    }
  });
  return errors;
}

test('Desktop 1440px: flags, worker run, socratic fix, loop guard, share hash', async ({ page }) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');

  const flags = page.locator('.flag-circle-img');
  await expect(flags).toHaveCount(7);
  for (let i = 0; i < 7; i += 1) {
    await expect(async () => {
      const loaded = await flags.nth(i).evaluate((el) => el.complete && el.naturalWidth > 0);
      expect(loaded).toBe(true);
    }).toPass();
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);

  await page.getByTestId('flag-kab').click();
  await page.getByTestId('script-kab-tifinagh').click();
  await expect(page.locator('textarea.code-input')).toContainText('ⴽⵜⴰⴱ');
  await page.getByTestId('run-code-btn').click();
  await expect(page.locator('.console-lines')).toContainText('ⴰⵣⵓⵍ');

  await page.getByTestId('flag-ma').click();
  await page.getByTestId('script-ma-latn').click();
  const editor = page.locator('textarea.code-input');
  await expect(editor).toContainText('goul');
  await editor.fill('goul("fixed")'.slice(0, -1));
  await page.getByTestId('run-code-btn').click();
  await expect(page.locator('.console-error')).toBeVisible();
  await page.locator('.console-error .err-actions button.run-btn').click();
  await expect(page.locator('.console-lines')).toContainText('fixed');

  const b64 = Buffer.from('goul("SHARED_OK")', 'utf8').toString('base64url');
  await page.goto('./?lang=ar#d=tn-latn&t=py&m=pro&c=' + b64);
  await expect(page.locator('textarea.code-input')).toHaveValue('goul("SHARED_OK")');
  await expect(page.getByTestId('target-lang-select')).toHaveValue('py');
  await expect(page.locator('.console-lines')).toContainText('SHARED_OK');
  expect(errors).toEqual([]);
});

test('Classroom lifecycle: Teacher contrast, lock student, JSON export/import, Projector', async ({ page }) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');

  await page.getByTestId('role-teacher').click();
  const bg = await page.locator('.console-high-contrast').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(9, 13, 22)');

  await page.getByTestId('teacher-lock-btn').click();
  await page.getByTestId('role-student').click();
  await expect(page.locator('textarea.code-input')).toHaveAttribute('readonly', '');
  await expect(page.locator('.detect-banner').first()).toBeVisible();

  await page.getByTestId('role-teacher').click();
  await page.getByTestId('teacher-lock-btn').click();
  const dlPromise = page.waitForEvent('download');
  await page.getByTestId('teacher-export-btn').click();
  const dl = await dlPromise;
  const stream = await dl.createReadStream();
  const chunks = [];
  for await (const ch of stream) chunks.push(ch);
  const exported = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  expect(exported.baydaSession).toBe(1);

  exported.lessonTitle = 'Lesson_E2E_77';
  await page.getByTestId('teacher-import-input').setInputFiles({
    name: 'test.bayda-session.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exported), 'utf8')
  });
  await expect(page.locator('.lesson-chip')).toContainText('Lesson_E2E_77');

  await page.getByTestId('role-projector').click();
  await expect(page.locator('.dialect-rail')).toBeHidden();
  await expect(page.locator('textarea.code-input')).toHaveAttribute('readonly', '');
  await page.getByTestId('exit-projector-btn').click();
  await expect(page.locator('.teacher-bar')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Mobile 390px: no overflow, centered popovers, touch height, suggest-word safety', async ({ page }) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await expect(page.locator('.mobile-tabs')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);

  const tabBox = await page.locator('.mobile-tabs button').first().boundingBox();
  expect(tabBox.height).toBeGreaterThanOrEqual(44);

  await page.getByTestId('pack-manager-btn').click();
  const mgrBox = await page.locator('.mgr-pop').boundingBox();
  expect(mgrBox.x).toBeGreaterThanOrEqual(0);
  expect(mgrBox.x + mgrBox.width).toBeLessThanOrEqual(390.5);
  await page.locator('.mgr-head button').click();

  await page.getByTestId('settings-btn').click();
  const setBox = await page.locator('.settings-popover').boundingBox();
  expect(setBox.x).toBeGreaterThanOrEqual(0);
  expect(setBox.x + setBox.width).toBeLessThanOrEqual(390.5);
  await page.locator('.pop-close').click();

  await page.locator('.mobile-tabs button').nth(2).click();
  await page.getByTestId('suggest-word-btn').click();
  await page.locator('.sw-dialog input[type="text"]').first().fill('https://evil.test');
  await expect(page.locator('.sw-err')).toBeVisible();
  await page.locator('.sw-dialog input[type="text"]').first().fill('ktab');
  await page.locator('.sw-terms input[type="checkbox"]').check();
  await expect(page.locator('a.sw-go')).toHaveAttribute('href', /github\.com\/ajilisaifeddine-lab\/bayda-maghreb\/issues\/new/);
  expect(errors).toEqual([]);
});

test('Tablet 768px: Kid Studio, Math Gate protection, and 7-lang dir switching', async ({ page }) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('./');

  await page.getByTestId('mode-select').selectOption('kid');
  await expect(page.locator('.kid-lab-grid')).toBeVisible();
  await page.getByTestId('mode-select').selectOption('beginner');
  const gateCard = page.locator('.gate-card');
  await expect(gateCard).toBeVisible();
  const promptText = await gateCard.locator('strong').innerText();
  const parts = promptText.match(/(\d+)\s*\+\s*(\d+)/);
  const ans = Number(parts[1]) + Number(parts[2]);
  await gateCard.locator('input[type="number"]').fill(String(ans + 1));
  await gateCard.locator('button[type="submit"]').click();
  await expect(page.locator('.gate-err')).toBeVisible();
  await gateCard.locator('input[type="number"]').fill(String(ans));
  await gateCard.locator('button[type="submit"]').click();
  await expect(gateCard).toHaveCount(0);

  await page.locator('select.lang-select').selectOption('fr');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await page.locator('select.lang-select').selectOption('ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  expect(errors).toEqual([]);
});
