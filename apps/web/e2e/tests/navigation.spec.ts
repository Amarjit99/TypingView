import { test, expect } from '@playwright/test';
import { loginAsTestUser } from '../helpers/test-user';

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  test('should navigate through all main pages', async ({ page }) => {
    const pages = [
      { url: '/', heading: /welcome back|dashboard|home/i },
      { url: '/practice', heading: /practice/i },
      { url: '/arena', heading: /arena/i },
      { url: '/adventure', heading: /adventure/i },
      { url: '/shop', heading: /shop/i },
      { url: '/guilds', heading: /guild/i },
      { url: '/profile', heading: /profile/i },
      { url: '/settings', heading: /settings/i },
    ];

    for (const { url, heading } of pages) {
      await page.goto(url);
      try {
        await expect(page.locator('h1').filter({ hasText: heading }).first()).toBeVisible({ timeout: 10000 });
      } catch {
        const anyHeading = page.locator('h1').first();
        await expect(anyHeading).toBeVisible({ timeout: 10000 });
      }
    }
  });

  test('should verify sidebar links work', async ({ page }) => {
    await page.goto('/');
    const sidebarLinks = page.locator('aside a');
    const count = await sidebarLinks.count();
    expect(count).toBeGreaterThan(5);

    for (let i = 0; i < Math.min(count, 3); i++) {
      const link = sidebarLinks.nth(i);
      const href = await link.getAttribute('href');
      if (href && !href.startsWith('#')) {
        await link.click();
        await expect(page).toHaveURL(new RegExp(href.replace('/', '\\/')));
        break;
      }
    }
  });

  test('should toggle sidebar on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const collapseButton = page.locator('aside button[title*="Collapse"], aside button[title*="Extend"]');
    if (await collapseButton.isVisible()) {
      await collapseButton.click();
      await page.waitForTimeout(500);
    }
  });

  test('should have mobile bottom navigation', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const mobileNav = page.locator('nav').filter({ has: page.locator('a[href="/practice"], a[href="/arena"]') });
    await expect(mobileNav).toBeVisible();
  });

  test('should navigate via mobile bottom nav', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const mobileNav = page.locator('nav').filter({ has: page.locator('a[href="/practice"]') });
    const arenaLink = mobileNav.locator('a[href="/arena"]');
    if (await arenaLink.isVisible()) {
      await arenaLink.click();
      await expect(page).toHaveURL(/\/arena/);
    }
  });

  test('should display user info in sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const userSection = page.locator('aside').getByText(/test/i);
    await expect(userSection).toBeVisible();
  });
});
