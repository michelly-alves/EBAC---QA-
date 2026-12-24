import { type Locator, type Page, expect } from '@playwright/test';
import { type Customer } from '../data/customers';
import { messages } from '../data/messages';

/** Trechos da URL de edição, como o site os usa. */
export type AddressType = 'faturamento' | 'entrega';

/** "Endereços" da conta: a página com os dois endereços salvos e o formulário de edição de cada um. */
export class AddressesPage {
  readonly page: Page;
  readonly form: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly country: Locator;
  readonly address: Locator;
  readonly city: Locator;
  readonly state: Locator;
  readonly postcode: Locator;
  readonly phone: Locator;
  readonly saveButton: Locator;
  readonly successMessage: Locator;
  readonly billingAddress: Locator;
  readonly shippingAddress: Locator;

  constructor(page: Page) {
    this.page = page;
    this.form = page.locator('.woocommerce-MyAccount-content form');
    // exact: true porque "Nome" é prefixo de "Nome da empresa" e "Endereço", de "Endereço de e-mail".
    const field = (name: string) => this.form.getByRole('textbox', { name, exact: true });
    this.firstName = field('Nome');
    this.lastName = field('Sobrenome');
    this.address = field('Endereço');
    this.city = field('Cidade');
    this.postcode = field('CEP');
    this.phone = field('Telefone');
    // O select2 esconde o <select> nativo do país e do estado. Escolher no nativo dispara o
    // "change" que o select2 e o WooCommerce escutam, como na escolha pela lista.
    this.country = this.form.locator('select[name$="_country"]');
    this.state = this.form.locator('select[name$="_state"]');
    this.saveButton = this.form.getByRole('button', { name: 'Salvar endereços' });
    this.successMessage = page.getByRole('alert').filter({ hasText: messages.account.addressSaved });
    // O tema troca a marcação padrão do WooCommerce: cada cartão é um div.address dentro de .addresses.
    const card = (title: string) =>
      page
        .locator('.addresses .address')
        .filter({ has: page.getByRole('heading', { name: title }) })
        .locator('address');
    this.billingAddress = card('Billing Address');
    this.shippingAddress = card('Shipping Address');
  }

  async gotoEdit(type: AddressType) {
    await this.page.goto(`/minha-conta/edit-address/${type}/`);
    await expect(this.form).toBeVisible();
  }

  /**
   * Numa conta nova, país e estado vêm vazios (no checkout já vêm Brasil e São Paulo).
   * O país vem antes do estado: trocar o país recria o campo de estado.
   */
  async fillAddress(c: Customer) {
    await this.firstName.fill(c.firstName);
    await this.lastName.fill(c.lastName);
    await this.country.selectOption('BR');
    await this.address.fill(c.address);
    await this.city.fill(c.city);
    await this.state.selectOption('SP');
    await this.postcode.fill(c.postcode);
    await this.phone.fill(c.phone);
  }

  async save() {
    await this.saveButton.click();
    await expect(this.successMessage).toBeVisible();
  }
}
