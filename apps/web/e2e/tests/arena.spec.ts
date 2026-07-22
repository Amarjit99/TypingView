import { test, expect } from '@playwright/test';
import { loginAsTestUser } from '../helpers/test-user';

test.describe('Arena', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  test('should navigate to arena and verify lobby loads', async ({ page }) => {
    await page.goto('/arena');
    await expect(page).toHaveTitle(/Arena|TypingMaster/i);

    const heading = page.getByRole('heading', { name: /arena/i });
    await expect(heading).toBeVisible();

    const quickPlayButton = page.getByText(/quick play/i);
    await expect(quickPlayButton).toBeVisible();

    const rankedButton = page.getByText(/ranked match/i);
    await expect(rankedButton).toBeVisible();

    const customButton = page.getByText(/custom/i);
    await expect(customButton).toBeVisible();
  });

  test('should open matchmaking queue on quick play click', async ({ page }) => {
    await page.goto('/arena');
    const quickPlayCard = page.getByText(/quick play/i).first();
    await quickPlayCard.click();

    const queueDialog = page.getByText(/searching|matchmaking|finding/i);
    await expect(queueDialog).toBeVisible({ timeout: 10000 });
  });

  test('should cancel matchmaking', async ({ page }) => {
    await page.goto('/arena');
    await page.getByText(/quick play/i).first().click();

    const cancelButton = page.getByRole('button', { name: /cancel/i });
    await expect(cancelButton).toBeVisible({ timeout: 10000 });
    await cancelButton.click();
  });

  test('should show create room modal', async ({ page }) => {
    await page.goto('/arena');
    await page.getByRole('button', { name: /create room/i }).click();

    await expect(page.getByText(/create|new room/i)).toBeVisible({ timeout: 5000 });
  });

  test('should display arena stats section', async ({ page }) => {
    await page.goto('/arena');
    const statsHeading = page.getByText(/your stats|matches|win rate|rank/i);
    await expect(statsHeading).toBeVisible({ timeout: 10000 });
  });

  test('should show active rooms list', async ({ page }) => {
    await page.goto('/arena');
    const roomsHeading = page.getByText(/active rooms/i);
    await expect(roomsHeading).toBeVisible();
  });

  test('should navigate to leaderboard from arena', async ({ page }) => {
    await page.goto('/arena');
    const leaderboardLink = page.getByRole('link', { name: /leaderboard/i });
    if (await leaderboardLink.isVisible()) {
      await leaderboardLink.click();
      await expect(page).toHaveURL(/leaderboard/);
    }
  });
});
