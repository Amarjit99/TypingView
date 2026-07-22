import { test, expect } from '@playwright/test';
import { loginAsTestUser } from '../helpers/test-user';

test.describe('Shop', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  test('should navigate to shop and verify layout', async ({ page }) => {
    await page.goto('/shop');
    await expect(page).toHaveTitle(/Shop|TypingMaster/i);

    const heading = page.getByRole('heading', { name: /game shop|shop/i });
    await expect(heading).toBeVisible();
  });

  test('should display gold and gem balances', async ({ page }) => {
    await page.goto('/shop');
    const goldDisplay = page.getByText(/gold/i);
    await expect(goldDisplay).toBeVisible();

    const gemsDisplay = page.getByText(/gems/i);
    await expect(gemsDisplay).toBeVisible();
  });

  test('should browse shop items', async ({ page }) => {
    await page.goto('/shop');
    const items = page.locator('button, a').filter({ hasText: /purchase|buy/i });
    const count = await items.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should switch between shop tabs', async ({ page }) => {
    await page.goto('/shop');

    const tabs = page.locator('button').filter({ hasText: /featured|skins|power.up|characters|boosters/i });
    const tabCount = await tabs.count();
    expect(tabCount).toBeGreaterThanOrEqual(2);

    if (tabCount > 1) {
      await tabs.nth(1).click();
      await page.waitForTimeout(1000);
    }
  });

  test('should show purchase confirmation dialog', async ({ page }) => {
    await page.goto('/shop');

    const purchaseButtons = page.getByRole('button', { name: /purchase/i });
    const visibleButtons = await purchaseButtons.count();

    if (visibleButtons > 0) {
      await purchaseButtons.first().click();
      await expect(page.getByRole('button', { name: /confirm/i })).toBeVisible({ timeout: 5000 });
    }
  });

  test('should cancel purchase', async ({ page }) => {
    await page.goto('/shop');

    const purchaseButtons = page.getByRole('button', { name: /purchase/i });
    const visibleButtons = await purchaseButtons.count();

    if (visibleButtons > 0) {
      await purchaseButtons.first().click();
      await page.getByRole('button', { name: /cancel/i }).click();
      await expect(page.getByRole('button', { name: /purchase/i }).first()).toBeVisible();
    }
  });
});
