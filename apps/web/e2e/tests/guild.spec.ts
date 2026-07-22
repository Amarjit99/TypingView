import { test, expect } from '@playwright/test';
import { loginAsTestUser } from '../helpers/test-user';

test.describe('Guilds', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  test('should navigate to guilds page', async ({ page }) => {
    await page.goto('/guilds');
    await expect(page).toHaveTitle(/Guild|TypingMaster/i);

    const heading = page.getByRole('heading', { name: /guilds/i });
    await expect(heading).toBeVisible();
  });

  test('should search for guilds', async ({ page }) => {
    await page.goto('/guilds');

    const searchInput = page.getByPlaceholder(/search guilds/i);
    await expect(searchInput).toBeVisible();

    await searchInput.fill('Test');
    await page.waitForTimeout(1000);
  });

  test('should show create guild button when not in a guild', async ({ page }) => {
    await page.goto('/guilds');

    const createButton = page.getByRole('button', { name: /create guild/i });
    await expect(createButton).toBeVisible();
  });

  test('should open create guild modal', async ({ page }) => {
    await page.goto('/guilds');

    await page.getByRole('button', { name: /create guild/i }).click();
    const modalContent = page.getByText(/create|new guild/i);
    await expect(modalContent).toBeVisible({ timeout: 5000 });
  });

  test('should show guild leaderboard section', async ({ page }) => {
    await page.goto('/guilds');
    const leaderboardSection = page.getByText(/top guilds/i);
    await expect(leaderboardSection).toBeVisible();
  });

  test('should display how guilds work info card', async ({ page }) => {
    await page.goto('/guilds');
    const infoCard = page.getByText(/how guilds work/i);
    await expect(infoCard).toBeVisible();
  });
});
