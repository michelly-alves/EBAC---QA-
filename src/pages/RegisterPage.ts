import { type Locator, type Page, expect } from '@playwright/test';
import { waitForStablePosition } from '../utils/layout';

export class RegisterPage {
  readonly page: Page;
  readonly form: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly registerButton: Locator;
  readonly strengthMeter: Locator;
  readonly errorNotice: Locator;

  constructor(page: Page) {
    this.page = page;
    this.form = page.locator('form.register');
    this.emailInput = this.form.getByLabel('Email address');
    this.passwordInput = this.form.getByLabel('Password');
    this.registerButton = this.form.getByRole('button', { name: 'Register' });
    this.strengthMeter = page.locator('#password_strength');
    this.errorNotice = page.locator('ul.woocommerce-error[role="alert"]');
  }

  async goto() {
    await this.page.goto('/minha-conta/');
    await expect(this.form).toBeVisible();
  }

  async fillCredentials(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
  }

  /**
   * O medidor de força de senha é inserido no "change" do campo (blur) e empurra o botão
   * ~30px para baixo. Se o clique acontece nesse momento ele cai no vazio (BUG-01).
   * Contorno: sair do campo e esperar o layout estabilizar antes de clicar.
   */
  async register(email: string, password: string) {
    await this.fillCredentials(email, password);
    await this.passwordInput.press('Tab');
    await waitForStablePosition(this.registerButton);
    await this.registerButton.click();
  }
}
