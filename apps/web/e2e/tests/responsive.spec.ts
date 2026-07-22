import { test, expect } from '@playwright/test';
import { loginAsTestUser } from '../helpers/test-user';

const VIEWPORTS = [
  { width: 375, height: 812, name: 'mobile' },
  { width: 768, height: 1024, name: 'tablet' },
  { width: 1024, height: 768, name: 'small-desktop' },
  { width: 1440, height: 900, name: 'desktop' },
  { width: 1920, height: 1080, name: 'wide' },
] as const;

const PAGES = ['/', '/practice', '/arena', '/shop', '/guilds', '/profile'];

test.describe('Responsive Layout', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  for (const viewport of VIEWPORTS) {
    for (const url of PAGES) {
      test(`should render ${url} at ${viewport.name} (${viewport.width}x${viewport.height})`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(url);

        const pageContent = page.locator('#__next, main, div[class*="mx-auto"]').first();
        await expect(pageContent).toBeVisible({ timeout: 15000 });

        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth;
        });
        expect(overflow).toBe(false);
      });
    }
  }

  test('should have accessible touch targets on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const interactiveElements = page.locator('a, button');
    const count = await interactiveElements.count();

    for (let i = 0; i < Math.min(count, 20); i++) {
      const el = interactiveElements.nth(i);
      const box = await el.boundingBox();
      if (box) {
        const isSmall = box.width < 44 || box.height < 44;
        if (isSmall) {
          const hasPadding = await el.evaluate((node: HTMLElement) => {
            const style = window.getComputedStyle(node);
            const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
            const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
            return (padX + node.offsetWidth) >= 44 || (padY + node.offsetHeight) >= 44;
          });
          expect(hasPadding).toBe(true);
        }
      }
    }
  });

  test('should show mobile bottom nav on small screens', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const bottomNav = page.locator('nav').filter({ has: page.locator('a[href]') }).last();
    await expect(bottomNav).toBeVisible();
    const box = await bottomNav.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.y + box.height).toBeCloseTo(812, -1);
    }
  });

  test('should show sidebar on desktop screens', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const sidebar = page.locator('aside');
    await expect(sidebar).toBeVisible();
  });
});
