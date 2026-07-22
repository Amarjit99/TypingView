import { test, expect } from '@playwright/test';
import { loginAsTestUser } from '../helpers/test-user';

test.describe('Typing Practice', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  test('should navigate to practice page', async ({ page }) => {
    await page.goto('/practice');
    await expect(page).toHaveTitle(/Practice|TypingMaster/i);

    const heading = page.getByRole('heading', { name: /practice/i });
    await expect(heading).toBeVisible();
  });

  test('should display mode selector with all modes', async ({ page }) => {
    await page.goto('/practice');

    await expect(page.getByRole('button', { name: /timed/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^words$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /quote/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /code/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /custom/i })).toBeVisible();
  });

  test('should switch between practice modes', async ({ page }) => {
    await page.goto('/practice');

    await page.getByRole('button', { name: /^words$/i }).click();
    await expect(page.getByText(/10 words|25 words|50 words/i)).toBeVisible();

    await page.getByRole('button', { name: /quote/i }).click();
    await expect(page.getByRole('button', { name: /start/i })).toBeVisible();
  });

  test('should start typing test and show live stats', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/practice');

    await page.getByRole('button', { name: /start/i }).click();
    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });

    await testArea.focus();
    await page.keyboard.type('The quick brown fox');

    await expect(page.getByText(/wpm/i)).toBeVisible();
    await expect(page.getByText(/accuracy|acc/i)).toBeVisible();
  });

  test('should complete a typing test and show results', async ({ page }) => {
    test.setTimeout(90000);
    await page.goto('/practice');

    await page.getByRole('button', { name: /start/i }).click();
    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });

    await testArea.focus();
    await page.keyboard.type('The quick brown fox jumps over the lazy dog');

    const completeBadge = page.getByText(/test complete/i);
    await expect(completeBadge).toBeVisible({ timeout: 60000 });

    const wpmDisplay = page.getByText(/words per minute|wpm/i);
    await expect(wpmDisplay).toBeVisible();

    const accuracyDisplay = page.getByText(/accuracy|acc/i);
    await expect(accuracyDisplay).toBeVisible();
  });

  test('should show cancel button during active test', async ({ page }) => {
    await page.goto('/practice');

    await page.getByRole('button', { name: /start/i }).click();
    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });

    const cancelButton = page.getByRole('button', { name: /cancel/i });
    await expect(cancelButton).toBeVisible();
  });

  test('should cancel an active test and return to setup', async ({ page }) => {
    await page.goto('/practice');

    await page.getByRole('button', { name: /start/i }).click();
    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: /cancel/i }).click();

    const startButton = page.getByRole('button', { name: /start/i });
    await expect(startButton).toBeVisible();
  });

  test('should disable mode selector while typing', async ({ page }) => {
    await page.goto('/practice');

    await page.getByRole('button', { name: /start/i }).click();
    const testArea = page.getByRole('textbox', { name: /typing test input area/i });
    await expect(testArea).toBeVisible({ timeout: 10000 });

    const timedButton = page.getByRole('button', { name: /timed/i });
    await expect(timedButton).toBeDisabled();
  });
});
