import { test, expect } from '@playwright/test';

test.describe('Practice Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    const emailInput = page.getByPlaceholder(/you@example\.com/i);
    const passwordInput = page.getByPlaceholder(/••••••••/i);
    await emailInput.fill('test@example.com');
    await passwordInput.fill('Password123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/\/$/);
  });

  test('should load practice page', async ({ page }) => {
    await page.goto('/practice');
    await expect(page).toHaveTitle(/Practice|TypingMaster/i);

    const heading = page.getByRole('heading', { name: /practice/i });
    await expect(heading).toBeVisible();
  });

  test('should display mode selector', async ({ page }) => {
    await page.goto('/practice');

    const timedButton = page.getByRole('button', { name: /timed/i });
    await expect(timedButton).toBeVisible();

    const wordsButton = page.getByRole('button', { name: /^words$/i });
    await expect(wordsButton).toBeVisible();

    const quoteButton = page.getByRole('button', { name: /quote/i });
    await expect(quoteButton).toBeVisible();

    const codeButton = page.getByRole('button', { name: /code/i });
    await expect(codeButton).toBeVisible();

    const customButton = page.getByRole('button', { name: /custom/i });
    await expect(customButton).toBeVisible();
  });

  test('should switch between practice modes', async ({ page }) => {
    await page.goto('/practice');

    const wordsButton = page.getByRole('button', { name: /^words$/i });
    await wordsButton.click();
    await expect(wordsButton).toHaveClass(/border-primary/);

    const quoteButton = page.getByRole('button', { name: /quote/i });
    await quoteButton.click();
    await expect(quoteButton).toHaveClass(/border-primary/);

    const codeButton = page.getByRole('button', { name: /code/i });
    await codeButton.click();
    await expect(codeButton).toHaveClass(/border-primary/);
  });

  test('should show duration options for timed mode', async ({ page }) => {
    await page.goto('/practice');

    const timedButton = page.getByRole('button', { name: /timed/i });
    await timedButton.click();

    const duration15 = page.getByRole('button', { name: /^15s$/i });
    await expect(duration15).toBeVisible();

    const duration30 = page.getByRole('button', { name: /^30s$/i });
    await expect(duration30).toBeVisible();

    const duration60 = page.getByRole('button', { name: /^60s$/i });
    await expect(duration60).toBeVisible();
  });

  test('should show word count options for words mode', async ({ page }) => {
    await page.goto('/practice');

    const wordsButton = page.getByRole('button', { name: /^words$/i });
    await wordsButton.click();

    const wordCount10 = page.getByRole('button', { name: /^10 words$/i });
    await expect(wordCount10).toBeVisible();

    const wordCount25 = page.getByRole('button', { name: /^25 words$/i });
    await expect(wordCount25).toBeVisible();

    const wordCount50 = page.getByRole('button', { name: /^50 words$/i });
    await expect(wordCount50).toBeVisible();
  });

  test('should disable mode selector while test is in progress', async ({ page }) => {
    await page.goto('/practice');

    const startButton = page.getByRole('button', { name: /start/i });
    await startButton.click();

    await page.waitForTimeout(500);

    const timedButton = page.getByRole('button', { name: /timed/i });
    await expect(timedButton).toBeDisabled();
  });

  test('should show typing test area after clicking start', async ({ page }) => {
    await page.goto('/practice');

    const startButton = page.getByRole('button', { name: /start/i });
    await startButton.click();

    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });
  });

  test('should show live stats while typing', async ({ page }) => {
    await page.goto('/practice');

    const startButton = page.getByRole('button', { name: /start/i });
    await startButton.click();

    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });

    await testArea.focus();
    await page.keyboard.type('The quick brown fox');

    const wpmStat = page.getByText(/wpm/i);
    await expect(wpmStat).toBeVisible();
  });

  test('should show results after test completion', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/practice');

    const startButton = page.getByRole('button', { name: /start/i });
    await startButton.click();

    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });

    await testArea.focus();
    await page.keyboard.type('The quick brown fox jumps over the lazy dog');

    const testCompleteBadge = page.getByText(/test complete/i);
    await expect(testCompleteBadge).toBeVisible({ timeout: 30000 });
  });

  test('should have responsive layout', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/practice');

    const heading = page.getByRole('heading', { name: /practice/i });
    await expect(heading).toBeVisible();

    const modeButtons = page.getByRole('button', { name: /timed|words|quote|code|custom/i });
    const count = await modeButtons.count();
    expect(count).toBeGreaterThanOrEqual(3);
  });

  test('should allow canceling an active test', async ({ page }) => {
    await page.goto('/practice');

    const startButton = page.getByRole('button', { name: /start/i });
    await startButton.click();

    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });

    const cancelButton = page.getByRole('button', { name: /cancel/i });
    await cancelButton.click();

    const startButtonAgain = page.getByRole('button', { name: /start/i });
    await expect(startButtonAgain).toBeVisible();
  });

  test('should allow retrying after completion', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/practice');

    const startButton = page.getByRole('button', { name: /start/i });
    await startButton.click();

    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });

    await testArea.focus();
    await page.keyboard.type('The quick brown fox jumps over the lazy dog');

    const tryAgainButton = page.getByRole('button', { name: /try again/i });
    await expect(tryAgainButton).toBeVisible({ timeout: 30000 });
  });
});
