import { type Locator, type Page, expect } from '@playwright/test';
import { messages } from '../data/messages';

/** "Senha perdida": pede o e-mail com o link para criar uma senha nova. */
export class LostPasswordPage {
  readonly page: Page;
  readonly form: Locator;
  readonly loginInput: Locator;
  readonly submitButton: Locator;
  readonly sentMessage: Locator;
  readonly errorNotice: Locator;

  constructor(page: Page) {
    this.page = page;
    this.form = page.locator('form.woocommerce-ResetPassword');
    this.loginInput = this.form.getByRole('textbox', { name: 'Nome de usuário ou e-mail' });
    this.submitButton = this.form.getByRole('button', { name: 'Redefinir senha' });
    this.sentMessage = page.getByRole('alert').filter({ hasText: messages.passwordReset.sent });
    this.errorNotice = page.locator('ul.woocommerce-error[role="alert"]');
  }

  async goto() {
    await this.page.goto('/minha-conta/lost-password/');
    await expect(this.form).toBeVisible();
  }

  async requestReset(usernameOrEmail: string) {
    await this.loginInput.fill(usernameOrEmail);
    await this.submitButton.click();
  }
}
