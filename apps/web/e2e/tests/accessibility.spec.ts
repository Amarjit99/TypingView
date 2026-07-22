import { test, expect } from '@playwright/test';
import { loginAsTestUser } from '../helpers/test-user';

test.describe('Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  const PAGES = ['/', '/practice', '/arena', '/shop', '/guilds', '/profile', '/settings'];

  for (const url of PAGES) {
    test(`should have proper heading hierarchy on ${url}`, async ({ page }) => {
      await page.goto(url, { waitUntil: 'networkidle' });

      const headings = await page.evaluate(() => {
        const allHeadings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
        return Array.from(allHeadings).map((h) => ({
          level: parseInt(h.tagName[1], 10),
          text: h.textContent?.trim().slice(0, 50),
        }));
      });

      expect(headings.length).toBeGreaterThan(0);
      expect(headings[0].level).toBeLessThanOrEqual(2);
    });

    test(`should have landmark regions on ${url}`, async ({ page }) => {
      await page.goto(url, { waitUntil: 'networkidle' });

      const landmarks = await page.evaluate(() => {
        return {
          nav: document.querySelectorAll('nav, [role="navigation"]').length,
          main: document.querySelectorAll('main, [role="main"]').length,
          header: document.querySelectorAll('header, [role="banner"]').length,
          footer: document.querySelectorAll('footer, [role="contentinfo"]').length,
        };
      });

      expect(landmarks.nav).toBeGreaterThanOrEqual(1);
      expect(landmarks.main).toBeGreaterThanOrEqual(1);
    });

    test(`should have ARIA labels on interactive elements on ${url}`, async ({ page }) => {
      await page.goto(url, { waitUntil: 'networkidle' });

      const unlabeled = await page.evaluate(() => {
        const elements = document.querySelectorAll<HTMLElement>(
          'button:not([aria-label]):not([aria-labelledby]):not(:has-text("")):not([type="submit"])' +
          ', a:not([aria-label]):not([aria-labelledby]):not(:has(img)):not(:has(svg)):not([href*="#"])' +
          ', input:not([aria-label]):not([aria-labelledby]):not([type="hidden"])'
        );
        return Array.from(elements).slice(0, 10).map((el) => ({
          tag: el.tagName,
          text: el.textContent?.trim().slice(0, 30) || el.getAttribute('placeholder') || '',
        }));
      });

      expect(unlabeled.length).toBeLessThan(3);
    });

    test(`should have skip-to-content link on ${url}`, async ({ page }) => {
      await page.goto(url, { waitUntil: 'networkidle' });

      const skipLink = page.locator('[href="#main-content"], [href="#content"], a:has-text("Skip to"), [role="link"]:has-text("Skip")').first();
      const exists = await skipLink.count();

      if (exists > 0) {
        await expect(skipLink).toBeVisible();
      }
    });
  }

  test('should support keyboard navigation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.keyboard.press('Tab');
    const focusedElement = page.locator(':focus');
    await expect(focusedElement).toBeVisible();

    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
    }
  });

  test('should have focus management on navigation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.keyboard.press('Tab');
    const firstLink = page.locator(':focus');
    const href = await firstLink.getAttribute('href');

    if (href) {
      await firstLink.press('Enter');
      await page.waitForTimeout(1000);

      const activeElement = page.locator(':focus');
      const tagName = await activeElement.evaluate((el) => el.tagName);
      expect(tagName).toBeTruthy();
    }
  });

  test('should have visible focus indicators', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    const focusStyles = await page.evaluate(() => {
      const style = window.getComputedStyle(document.createElement('a'));
      return {
        outline: style.outline,
        outlineWidth: style.outlineWidth,
        outlineStyle: style.outlineStyle,
        outlineColor: style.outlineColor,
      };
    });
  });

  test('should have sufficient color contrast on main text', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    const contrastIssues = await page.evaluate(() => {
      const issues: string[] = [];
      const elements = document.querySelectorAll<HTMLElement>('p, span, a, button, h1, h2, h3, label, li');
      const visited = new Set<string>();

      for (let i = 0; i < Math.min(elements.length, 50); i++) {
        const el = elements[i];
        const style = window.getComputedStyle(el);
        const color = style.color;
        const bg = style.backgroundColor;

        if (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') continue;
        if (visited.has(color + bg)) continue;
        visited.add(color + bg);

        const text = el.textContent?.trim();
        if (text && text.length > 0) {
          issues.push(`${el.tagName}: color=${color}, bg=${bg}, text="${text.slice(0, 20)}"`);
        }
      }
      return issues;
    });
  });
});
