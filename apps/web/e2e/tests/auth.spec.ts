import { test, expect } from '@playwright/test';
import { LoginPage } from '../helpers/page-objects/LoginPage';
import { TEST_USER, loginAsTestUser } from '../helpers/test-user';

test.describe('Authentication', () => {
  test.describe('Login Page', () => {
    test('should render login page correctly', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();
      await expect(loginPage.emailInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
      await expect(loginPage.signInButton).toBeVisible();
      await expect(loginPage.forgotPasswordLink).toBeVisible();
      await expect(loginPage.signUpLink).toBeVisible();
      await expect(loginPage.googleButton).toBeVisible();
      await expect(loginPage.githubButton).toBeVisible();
    });

    test('should fill credentials and submit', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.fillCredentials(TEST_USER.email, TEST_USER.password);
      await loginPage.submit();

      await page.waitForURL(/\/$/);
      await expect(page.getByRole('heading', { name: /welcome back/i })).not.toBeVisible();
    });

    test('should redirect to dashboard after successful login', async ({ page }) => {
      await loginAsTestUser(page);
      await expect(page).toHaveURL(/\/$/);
    });

    test('should show error for invalid credentials', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.login('wrong@email.com', 'WrongPass123!');

      await expect(loginPage.errorMessage).toBeVisible({ timeout: 15000 });
    });
  });

  test.describe('Protected Routes', () => {
    test('should redirect unauthenticated users to login', async ({ page }) => {
      await page.goto('/');
      await page.waitForURL(/\/login/);
      await expect(page).toHaveURL(/\/login/);
    });

    test('should redirect to login when accessing practice without auth', async ({ page }) => {
      await page.goto('/practice');
      await page.waitForURL(/\/login/);
    });

    test('should redirect to login when accessing arena without auth', async ({ page }) => {
      await page.goto('/arena');
      await page.waitForURL(/\/login/);
    });

    test('should redirect to login when accessing shop without auth', async ({ page }) => {
      await page.goto('/shop');
      await page.waitForURL(/\/login/);
    });

    test('should redirect to login when accessing guilds without auth', async ({ page }) => {
      await page.goto('/guilds');
      await page.waitForURL(/\/login/);
    });

    test('should redirect to login when accessing settings without auth', async ({ page }) => {
      await page.goto('/settings');
      await page.waitForURL(/\/login/);
    });
  });
});
