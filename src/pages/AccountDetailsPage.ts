import { type Locator, type Page, expect } from '@playwright/test';
import { messages } from '../data/messages';
import { waitForStablePosition } from '../utils/layout';

/** "Detalhes da conta": nome, nome de exibição, e-mail e troca de senha ficam num formulário só. */
export class AccountDetailsPage {
  readonly page: Page;
  readonly form: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly displayName: Locator;
  readonly email: Locator;
  readonly currentPassword: Locator;
  readonly newPassword: Locator;
  readonly confirmPassword: Locator;
  readonly saveButton: Locator;
  readonly successMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.form = page.locator('form.woocommerce-EditAccountForm');
    this.firstName = this.form.getByLabel('First name');
    this.lastName = this.form.getByLabel('Last name');
    this.displayName = this.form.getByLabel('Display name');
    this.email = this.form.getByLabel('Email address');
    this.currentPassword = this.form.getByLabel('Current Password');
    // Regex com início fixo: "Confirm New Password" também contém "New Password".
    this.newPassword = this.form.getByLabel(/^New Password/);
    this.confirmPassword = this.form.getByLabel('Confirm New Password');
    this.saveButton = this.form.getByRole('button', { name: 'Save changes' });
    this.successMessage = page.getByRole('alert').filter({ hasText: messages.account.detailsSaved });
  }

  async goto() {
    await this.page.goto('/minha-conta/edit-account/');
    await expect(this.form).toBeVisible();
  }

  async fillName(firstName: string, lastName: string, displayName: string) {
    await this.firstName.fill(firstName);
    await this.lastName.fill(lastName);
    await this.displayName.fill(displayName);
  }

  async fillPasswordChange(current: string, next: string) {
    await this.currentPassword.fill(current);
    await this.newPassword.fill(next);
    await this.confirmPassword.fill(next);
    await this.confirmPassword.press('Tab');
  }

  /**
   * O medidor de força de senha aparece ao sair do campo e move o botão (~80px na medição),
   * o mesmo efeito do BUG-01 no cadastro. Por isso espera o botão parar antes de clicar.
   */
  async save() {
    await waitForStablePosition(this.saveButton);
    await this.saveButton.click();
    await expect(this.successMessage).toBeVisible();
  }
}
