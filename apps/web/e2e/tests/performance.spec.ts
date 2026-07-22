import { test, expect } from '@playwright/test';
import { loginAsTestUser } from '../helpers/test-user';

test.describe('Performance', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
  });

  const PAGES = ['/', '/practice', '/arena', '/shop', '/guilds', '/profile', '/settings'];

  for (const url of PAGES) {
    test(`should load ${url} under 3 seconds`, async ({ page }) => {
      const start = Date.now();
      await page.goto(url, { waitUntil: 'networkidle' });
      const loadTime = Date.now() - start;

      expect(loadTime).toBeLessThan(3000);
    });
  }

  for (const url of PAGES) {
    test(`should have LCP under 2.5s for ${url}`, async ({ page }) => {
      await page.goto(url, { waitUntil: 'networkidle' });

      const lcp = await page.evaluate(() => {
        return new Promise<number>((resolve) => {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length > 0) {
              resolve(entries[entries.length - 1].startTime);
            } else {
              resolve(0);
            }
          }).observe({ type: 'largest-contentful-paint', buffered: true });
          setTimeout(() => resolve(0), 5000);
        });
      });

      expect(lcp).toBeLessThan(2500);
    });
  }

  for (const url of PAGES) {
    test(`should have no console errors on ${url}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          errors.push(msg.text());
        }
      });

      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(2000);

      expect(errors.length).toBe(0);
    });
  }

  test('should maintain performance under multiple navigations', async ({ page }) => {
    const times: number[] = [];

    for (const url of ['/', '/practice', '/arena', '/shop', '/guilds', '/profile']) {
      const start = Date.now();
      await page.goto(url, { waitUntil: 'networkidle' });
      times.push(Date.now() - start);
    }

    for (const time of times) {
      expect(time).toBeLessThan(3000);
    }
  });

  test('should not exceed 50MB memory usage on key pages', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    const memory = await page.evaluate(() => {
      const perf = (performance as any);
      return perf?.memory?.usedJSHeapSize || 0;
    });

    if (memory > 0) {
      expect(memory).toBeLessThan(50 * 1024 * 1024);
    }
  });

  test('should have acceptable DOM size', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    const domStats = await page.evaluate(() => {
      return {
        domElements: document.querySelectorAll('*').length,
        maxDepth: (() => {
          let max = 0;
          const walk = (node: Element, depth: number) => {
            max = Math.max(max, depth);
            for (let i = 0; i < node.children.length; i++) {
              walk(node.children[i], depth + 1);
            }
          };
          walk(document.documentElement, 0);
          return max;
        })(),
      };
    });

    expect(domStats.domElements).toBeLessThan(1500);
    expect(domStats.maxDepth).toBeLessThan(30);
  });
});
