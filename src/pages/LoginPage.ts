import { type Locator, type Page, expect } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly form: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorNotice: Locator;

  constructor(page: Page) {
    this.page = page;
    // A página tem dois formulários com "Password *" (Login e Register): tudo é escopado no form de login.
    this.form = page.locator('form.woocommerce-form-login');
    this.usernameInput = this.form.getByLabel('Username or email address');
    this.passwordInput = this.form.getByLabel('Password');
    this.loginButton = this.form.getByRole('button', { name: 'Login' });
    this.errorNotice = page.locator('ul.woocommerce-error[role="alert"]');
  }

  async goto() {
    await this.page.goto('/minha-conta/');
    await expect(this.form).toBeVisible();
  }

  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async expectError(message: string) {
    await expect(this.errorNotice).toBeVisible();
    await expect(this.errorNotice).toContainText(message);
  }
}
