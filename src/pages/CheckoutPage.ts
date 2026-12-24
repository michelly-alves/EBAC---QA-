import { type Locator, type Page, expect } from '@playwright/test';
import { type Customer } from '../data/customers';

export type PaymentMethod = 'Transferência bancária' | 'Cheque' | 'Pagamento na entrega';

export class CheckoutPage {
  readonly page: Page;
  readonly form: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly address: Locator;
  readonly city: Locator;
  readonly postcode: Locator;
  readonly phone: Locator;
  readonly email: Locator;
  readonly terms: Locator;
  readonly termsLink: Locator;
  /** Texto dos termos, que o link "termos e condições" abre dentro do próprio checkout. */
  readonly termsContent: Locator;
  readonly privacyPolicyLink: Locator;
  readonly placeOrderButton: Locator;
  readonly reviewTable: Locator;
  readonly reviewTotal: Locator;
  readonly errorNotice: Locator;
  readonly errors: Locator;
  readonly cartProblemsMessage: Locator;
  readonly backToCartLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.form = page.locator('form.checkout');
    // exact: true porque "Endereço" é prefixo de "Endereço de e-mail".
    const field = (name: string) => this.form.getByRole('textbox', { name, exact: true });
    this.firstName = field('Nome');
    this.lastName = field('Sobrenome');
    this.address = field('Endereço');
    this.city = field('Cidade');
    this.postcode = field('CEP');
    this.phone = field('Telefone');
    this.email = field('Endereço de e-mail');
    this.terms = this.form.getByRole('checkbox', { name: /Li e concordo com o\(s\) termos e condições/ });
    this.termsLink = this.form.getByRole('link', { name: 'termos e condições' });
    this.termsContent = this.form.locator('.woocommerce-terms-and-conditions');
    this.privacyPolicyLink = this.form.getByRole('link', { name: 'política de privacidade' });
    this.placeOrderButton = page.getByRole('button', { name: 'Finalizar compra' });
    this.reviewTable = page.locator('table.woocommerce-checkout-review-order-table');
    this.reviewTotal = this.reviewTable.locator('tr.order-total .amount');
    this.errorNotice = page.locator('ul.woocommerce-error');
    this.errors = this.errorNotice.locator('li');
    this.cartProblemsMessage = page.getByText('Existem alguns problemas com os itens em seu carrinho.');
    this.backToCartLink = page.getByRole('link', { name: 'Retornar para o carrinho' });
  }

  async goto() {
    await this.page.goto('/checkout/');
  }

  async expectLoaded() {
    await expect(this.form).toBeVisible();
    await expect(this.reviewTable).toBeVisible();
  }

  reviewItem(cartName: string): Locator {
    return this.reviewTable.locator('tr.cart_item').filter({ hasText: cartName });
  }

  /** País e estado já vêm como Brasil / São Paulo; os dados de teste usam um endereço de SP. */
  async fillBilling(c: Customer) {
    await this.firstName.fill(c.firstName);
    await this.lastName.fill(c.lastName);
    await this.address.fill(c.address);
    await this.city.fill(c.city);
    await this.postcode.fill(c.postcode);
    await this.phone.fill(c.phone);
    await this.email.fill(c.email);
  }

  paymentMethod(method: PaymentMethod): Locator {
    return this.form.getByRole('radio', { name: method });
  }

  /** Caixa com a instrução da forma de pagamento. O WooCommerce mostra só a da forma marcada. */
  paymentInstructions(method: PaymentMethod): Locator {
    return this.form
      .locator('li.wc_payment_method')
      .filter({ has: this.page.getByRole('radio', { name: method }) })
      .locator('.payment_box');
  }

  async selectPayment(method: PaymentMethod) {
    await this.paymentMethod(method).check();
  }

  /** O link abre em outra aba (target="_blank"). Devolve a aba, já carregada. */
  async openPrivacyPolicy(): Promise<Page> {
    const [policy] = await Promise.all([this.page.waitForEvent('popup'), this.privacyPolicyLink.click()]);
    await policy.waitForLoadState('domcontentloaded');
    return policy;
  }

  async acceptTerms() {
    await this.terms.check();
  }

  async placeOrder() {
    await this.placeOrderButton.click();
    await this.page.waitForURL('**/checkout/order-received/**');
  }

  /**
   * Num reenvio, as mensagens do envio anterior continuam na tela até a resposta chegar,
   * e podem ter o mesmo texto das novas. Por isso marca as atuais e espera uma lista nova.
   * Depende do `submit_error` do checkout.js do WooCommerce, que remove a lista antiga e
   * insere outra. Se um dia ele passar a editar a lista no lugar, a espera estoura o
   * timeout: o teste fica vermelho, nunca verde por engano.
   */
  async submitExpectingErrors() {
    await this.errorNotice.evaluateAll((lists) => lists.forEach((el) => el.setAttribute('data-qa-stale', 'true')));
    await this.placeOrderButton.click();
    await expect(this.page.locator('ul.woocommerce-error:not([data-qa-stale])')).toBeVisible();
  }
}
