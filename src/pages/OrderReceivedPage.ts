import { type Locator, type Page } from '@playwright/test';

export class OrderReceivedPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly thankYou: Locator;
  readonly orderNumber: Locator;
  readonly email: Locator;
  readonly total: Locator;
  readonly paymentMethod: Locator;
  readonly orderDetails: Locator;
  /** Rodapé da tabela do pedido: subtotal, método de pagamento e total. */
  readonly orderTotals: Locator;
  readonly billingAddress: Locator;
  /**
   * Dados bancários que o gateway de transferência do WooCommerce imprime no "Pedido recebido"
   * quando a conta da loja está cadastrada. Neste ambiente não aparecem (BUG-13a).
   */
  readonly bankDetails: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { level: 1, name: 'Pedido recebido' });
    this.thankYou = page.locator('.woocommerce-thankyou-order-received');
    const overview = page.locator('ul.woocommerce-order-overview');
    this.orderNumber = overview.locator('.woocommerce-order-overview__order strong');
    this.email = overview.locator('.woocommerce-order-overview__email strong');
    this.total = overview.locator('.woocommerce-order-overview__total .amount');
    this.paymentMethod = overview.locator('.woocommerce-order-overview__payment-method strong');
    this.orderDetails = page.locator('table.woocommerce-table--order-details');
    this.orderTotals = this.orderDetails.locator('tfoot');
    this.billingAddress = page.locator('.woocommerce-customer-details address');
    this.bankDetails = page.locator('.woocommerce-bacs-bank-details');
  }

  item(cartName: string): Locator {
    return this.orderDetails.locator('tr').filter({ hasText: cartName });
  }

  async orderId(): Promise<string> {
    return (await this.orderNumber.innerText()).trim();
  }
}
