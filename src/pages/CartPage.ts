import { type Locator, type Page, expect } from '@playwright/test';
import { messages } from '../data/messages';
import { toCents } from '../utils/money';

export class CartPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly form: Locator;
  readonly updateCartButton: Locator;
  readonly checkoutLink: Locator;
  readonly items: Locator;
  readonly subtotal: Locator;
  readonly total: Locator;
  readonly notice: Locator;
  readonly errorNotice: Locator;
  readonly alerts: Locator;
  readonly emptyState: Locator;
  readonly couponInput: Locator;
  readonly applyCouponButton: Locator;
  readonly couponError: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { level: 1, name: 'Carrinho' });
    this.form = page.locator('form.woocommerce-cart-form');
    this.updateCartButton = page.getByRole('button', { name: 'Update Cart' });
    this.checkoutLink = page.getByRole('link', { name: 'Concluir compra' });
    this.items = page.locator('tr.cart_item');
    this.subtotal = page.locator('.cart_totals tr.cart-subtotal .amount');
    this.total = page.locator('.cart_totals tr.order-total .amount');
    this.notice = page.locator('.woocommerce-message[role="alert"]');
    this.errorNotice = page.locator('ul.woocommerce-error');
    this.alerts = page.getByRole('alert');
    this.emptyState = page.getByRole('status').filter({ hasText: messages.cart.empty });
    this.couponInput = page.getByRole('textbox', { name: 'Coupon:' });
    this.applyCouponButton = page.getByRole('button', { name: 'Apply Coupon' });
    // Pelo id, não pelo role: o WooCommerce mostra o erro do cupom abaixo do campo assim que o cupom é
    // recusado, e só põe role="alert" depois da atualização automática do carrinho que vem em seguida.
    // Quando essa atualização cai num 502, o cliente vê a mensagem, mas ela fica sem o role.
    this.couponError = page.locator('#coupon-error-notice');
  }

  async goto() {
    await this.page.goto('/carrinho/');
    await expect(this.heading).toBeVisible();
  }

  item(cartName: string): Locator {
    return this.items.filter({ hasText: cartName });
  }

  quantityInput(cartName: string): Locator {
    return this.item(cartName).getByRole('spinbutton', { name: 'Qty' });
  }

  plusButton(cartName: string): Locator {
    return this.item(cartName).getByRole('button', { name: '+' });
  }

  minusButton(cartName: string): Locator {
    return this.item(cartName).getByRole('button', { name: '-', exact: true });
  }

  /** O código do cupom aparece na mensagem em qualquer idioma: filtrar por ele não depende da tradução. */
  couponMessage(code: string): Locator {
    return this.couponError.filter({ hasText: code.toLowerCase() });
  }

  unitPrice(cartName: string): Locator {
    return this.item(cartName).locator('td.product-price');
  }

  lineSubtotal(cartName: string): Locator {
    return this.item(cartName).locator('td.product-subtotal');
  }

  /** Leitura pontual, para medições anexadas como evidência. Para asserção, use `toHaveCents`. */
  async lineSubtotalCents(cartName: string): Promise<number> {
    return toCents(await this.lineSubtotal(cartName).innerText());
  }

  /** Leitura pontual, para medições anexadas como evidência. Para asserção, use `toHaveCents`. */
  async totalCents(): Promise<number> {
    return toCents(await this.total.innerText());
  }

  /**
   * Altera a quantidade digitando no campo e saindo dele (Tab), como o usuário faz.
   * O tema atualiza o carrinho sozinho no "change" do campo (dispara um clique em "Update Cart").
   * Clicar em "Update Cart" logo depois disputaria com essa atualização automática.
   */
  async changeQuantity(cartName: string, qty: number) {
    const input = this.quantityInput(cartName);
    await input.fill(String(qty));
    await this.waitForCartUpdate(() => input.press('Tab'));
  }

  /** Um clique em "+" seguido de "Update Cart". */
  async incrementOnceAndUpdate(cartName: string) {
    await this.clickOnceAndUpdate(this.plusButton(cartName));
  }

  /** Um clique em "−" seguido de "Update Cart". */
  async decrementOnceAndUpdate(cartName: string) {
    await this.clickOnceAndUpdate(this.minusButton(cartName));
  }

  /**
   * Só um clique: a partir do segundo, o tema atualiza sozinho (ver BUG-05 no README).
   * Depois de cada atualização o "Update Cart" volta a ficar desabilitado, e o próximo clique volta a ser o primeiro.
   */
  private async clickOnceAndUpdate(button: Locator) {
    await button.click();
    await expect(this.updateCartButton).toBeEnabled();
    await this.waitForCartUpdate(() => this.updateCartButton.click());
  }

  /**
   * Executa a ação que dispara o update e espera o carrinho ser de fato redesenhado.
   * O update é AJAX: depois da resposta o WooCommerce troca o HTML do formulário e dos totais.
   * Esperar só a resposta (ou a mensagem "Carrinho atualizado.", que pode ser de um update anterior)
   * faz o teste ler o total antigo. Por isso o formulário atual é marcado e esperamos um novo.
   */
  async waitForCartUpdate(trigger: () => Promise<void>) {
    await this.waitForRerender(trigger);
    await expect(this.notice.filter({ hasText: messages.cart.updated })).toBeVisible();
  }

  /**
   * Envia uma quantidade ignorando o limite "max" do campo.
   * Simula o estoque caindo entre "adicionar" e "atualizar" (outro cliente compra antes)
   * ou uma requisição manipulada. Não exige "Carrinho atualizado.": a validação é do servidor.
   */
  async forceQuantity(cartName: string, qty: number) {
    const input = this.quantityInput(cartName);
    await input.evaluate((el) => el.removeAttribute('max'));
    await input.fill(String(qty));
    await this.waitForRerender(() => input.press('Tab'));
  }

  private async waitForRerender(trigger: () => Promise<void>) {
    await this.form.evaluate((el) => el.setAttribute('data-qa-stale', 'true'));
    await Promise.all([
      this.page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/carrinho')),
      trigger(),
    ]);
    await expect(this.page.locator('form.woocommerce-cart-form:not([data-qa-stale])')).toBeVisible();
  }

  /** O cupom é aplicado via AJAX; a mensagem volta na resposta e é inserida como alert. */
  async applyCoupon(code: string) {
    await this.couponInput.fill(code);
    await Promise.all([
      this.page.waitForResponse((r) => r.url().includes('apply_coupon')),
      this.applyCouponButton.click(),
    ]);
  }

  async removeItem(cartName: string) {
    await this.item(cartName).getByRole('link', { name: 'Remove this item' }).click();
  }

  async proceedToCheckout() {
    await this.checkoutLink.click();
    await this.page.waitForURL('**/checkout/');
  }
}
