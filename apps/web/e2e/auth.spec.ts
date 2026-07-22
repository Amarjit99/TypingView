import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test.describe('Login Page', () => {
    test('should render login page correctly', async ({ page }) => {
      await page.goto('/login');
      await expect(page).toHaveTitle(/TypingMaster|Login|Sign In/);

      const heading = page.getByRole('heading', { name: /sign in/i });
      await expect(heading).toBeVisible();

      const emailInput = page.getByPlaceholder(/you@example\.com/i);
      await expect(emailInput).toBeVisible();

      const passwordInput = page.getByPlaceholder(/••••••••/i);
      await expect(passwordInput).toBeVisible();

      const signInButton = page.getByRole('button', { name: /sign in/i });
      await expect(signInButton).toBeVisible();

      const forgotPasswordLink = page.getByRole('link', { name: /forgot password/i });
      await expect(forgotPasswordLink).toBeVisible();

      const signUpLink = page.getByRole('link', { name: /sign up/i });
      await expect(signUpLink).toBeVisible();
    });

    test('should show validation errors for empty fields', async ({ page }) => {
      await page.goto('/login');
      const signInButton = page.getByRole('button', { name: /sign in/i });

      await signInButton.click();

      const emailInput = page.getByPlaceholder(/you@example\.com/i);
      const validationMessage = await emailInput.evaluate((el: HTMLInputElement) => el.validationMessage);
      expect(validationMessage).toBeTruthy();
    });

    test('should show validation error for invalid email', async ({ page }) => {
      await page.goto('/login');
      const emailInput = page.getByPlaceholder(/you@example\.com/i);

      await emailInput.fill('not-an-email');
      await emailInput.evaluate((el: HTMLInputElement) => el.reportValidity());

      const validationMessage = await emailInput.evaluate((el: HTMLInputElement) => el.validationMessage);
      expect(validationMessage).toBeTruthy();
    });

    test('should navigate to dashboard on successful login', async ({ page }) => {
      await page.goto('/login');

      const emailInput = page.getByPlaceholder(/you@example\.com/i);
      const passwordInput = page.getByPlaceholder(/••••••••/i);
      const signInButton = page.getByRole('button', { name: /sign in/i });

      await emailInput.fill('test@example.com');
      await passwordInput.fill('Password123!');
      await signInButton.click();

      await page.waitForURL(/\/$/);
      await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible({ timeout: 10000 });
    });

    test('should toggle password visibility', async ({ page }) => {
      await page.goto('/login');
      const passwordInput = page.getByPlaceholder(/••••••••/i);
      const toggleButton = page.getByRole('button', { name: /show|hide/i });

      await expect(toggleButton).toBeVisible();
      await toggleButton.click();
      await expect(passwordInput).toHaveAttribute('type', 'text');
      await toggleButton.click();
      await expect(passwordInput).toHaveAttribute('type', 'password');
    });

    test('should navigate to forgot password page', async ({ page }) => {
      await page.goto('/login');
      const forgotLink = page.getByRole('link', { name: /forgot password/i });
      await forgotLink.click();
      await expect(page).toHaveURL(/forgot-password/);
    });
  });

  test.describe('Register Page', () => {
    test('should render register page correctly', async ({ page }) => {
      await page.goto('/register');
      await expect(page).toHaveTitle(/TypingMaster|Register|Sign Up/i);

      const heading = page.getByRole('heading', { name: /sign up/i });
      await expect(heading).toBeVisible();

      const emailInput = page.getByPlaceholder(/you@example\.com/i);
      await expect(emailInput).toBeVisible();

      const usernameInput = page.getByPlaceholder(/yourusername/i);
      await expect(usernameInput).toBeVisible();

      const createAccountButton = page.getByRole('button', { name: /create account/i });
      await expect(createAccountButton).toBeVisible();

      const signInLink = page.getByRole('link', { name: /sign in/i });
      await expect(signInLink).toBeVisible();
    });

    test('should show validation error for password mismatch', async ({ page }) => {
      await page.goto('/register');

      const emailInput = page.getByPlaceholder(/you@example\.com/i);
      const usernameInput = page.getByPlaceholder(/yourusername/i);
      const passwordInput = page.locator('input[type="password"]').first();
      const confirmPasswordInput = page.locator('input[type="password"]').nth(1);

      await emailInput.fill('test@example.com');
      await usernameInput.fill('testuser');
      await passwordInput.fill('Password123!');
      await confirmPasswordInput.fill('DifferentPassword!');

      const createButton = page.getByRole('button', { name: /create account/i });
      await createButton.click();

      const passwordError = page.getByText(/passwords do not match/i);
      await expect(passwordError).toBeVisible();
    });

    test('should show validation error for short username', async ({ page }) => {
      await page.goto('/register');
      const usernameInput = page.getByPlaceholder(/yourusername/i);
      const createButton = page.getByRole('button', { name: /create account/i });

      await usernameInput.fill('ab');
      await createButton.click();

      const usernameError = page.getByText(/username must be at least 3 characters/i);
      await expect(usernameError).toBeVisible();
    });

    test('should show validation error for short password', async ({ page }) => {
      await page.goto('/register');
      const passwordInput = page.locator('input[type="password"]').first();
      const createButton = page.getByRole('button', { name: /create account/i });

      await passwordInput.fill('1234567');
      await createButton.click();

      const passwordError = page.getByText(/password must be at least 8 characters/i);
      await expect(passwordError).toBeVisible();
    });
  });

  test.describe('Protected Routes', () => {
    test('should redirect unauthenticated users to login', async ({ page }) => {
      await page.goto('/');
      // If not authenticated, should redirect to /login
      await page.waitForURL(/\/login/);
      await expect(page).toHaveURL(/\/login/);
    });

    test('should redirect to login when accessing practice without auth', async ({ page }) => {
      await page.goto('/practice');
      await page.waitForURL(/\/login/);
      await expect(page).toHaveURL(/\/login/);
    });

    test('should redirect to login when accessing multiplayer without auth', async ({ page }) => {
      await page.goto('/multiplayer');
      await page.waitForURL(/\/login/);
      await expect(page).toHaveURL(/\/login/);
    });

    test('should redirect to login when accessing settings without auth', async ({ page }) => {
      await page.goto('/settings');
      await page.waitForURL(/\/login/);
      await expect(page).toHaveURL(/\/login/);
    });
  });
});
