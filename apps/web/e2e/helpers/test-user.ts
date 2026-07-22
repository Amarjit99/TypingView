import { Page } from '@playwright/test';

export const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'test@typequest.com',
  password: process.env.TEST_USER_PASSWORD || 'TestPass123!',
  username: 'TestQuestUser',
  displayName: 'Test Quest',
};

export async function loginAsTestUser(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByPlaceholder(/you@example\.com/i).fill(TEST_USER.email);
  await page.getByPlaceholder(/••••••••/i).fill(TEST_USER.password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL(/\/$/);
}

export async function loginAs(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.getByPlaceholder(/you@example\.com/i).fill(email);
  await page.getByPlaceholder(/••••••••/i).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
}

export async function registerTestUser(page: Page): Promise<string> {
  const uniqueId = Date.now().toString(36);
  const email = `test-${uniqueId}@typequest.com`;
  const username = `user-${uniqueId}`;
  const password = 'TestPass123!';

  await page.goto('/register');
  await page.getByPlaceholder(/you@example\.com/i).fill(email);
  await page.getByPlaceholder(/yourusername/i).fill(username);
  await page.locator('input[type="password"]').first().fill(password);
  await page.locator('input[type="password"]').nth(1).fill(password);
  await page.getByRole('button', { name: /create account/i }).click();

  return email;
}
