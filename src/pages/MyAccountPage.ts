import { type Locator, type Page, expect } from '@playwright/test';
import { messages } from '../data/messages';

export class MyAccountPage {
  readonly page: Page;
  readonly content: Locator;
  readonly navigation: Locator;
  readonly greeting: Locator;
  readonly logoutLink: Locator;
  readonly ordersTable: Locator;
  /** Linhas de pedido em "Meus pedidos" (uma por pedido). */
  readonly orderRows: Locator;
  /** Aviso exibido quando há pedidos de visitante com o e-mail da conta ainda não vinculados. */
  readonly confirmEmailNotice: Locator;
  readonly confirmEmailLink: Locator;
  readonly orderSummary: Locator;
  readonly orderDetails: Locator;
  readonly orderBillingAddress: Locator;
  readonly orderDetailsTotal: Locator;

  constructor(page: Page) {
    this.page = page;
    this.content = page.locator('.woocommerce-MyAccount-content');
    this.navigation = page.getByRole('navigation', { name: 'Account pages' });
    this.greeting = this.content.locator('p').filter({ hasText: 'Olá,' });
    this.logoutLink = this.navigation.getByRole('link', { name: 'Log out' });
    this.ordersTable = page.locator('table.woocommerce-orders-table');
    this.orderRows = this.ordersTable.locator('tbody tr.woocommerce-orders-table__row');
    this.confirmEmailNotice = page.getByText(messages.account.confirmEmailToSeeOrders);
    this.confirmEmailLink = page.getByRole('link', { name: 'Confirm email address' });
    // "O pedido #4965 foi realizado em ... e atualmente está Aguardando."
    this.orderSummary = this.content.locator('p').filter({ has: page.locator('mark.order-number') });
    this.orderDetails = page.locator('table.woocommerce-table--order-details');
    this.orderBillingAddress = page.locator('.woocommerce-customer-details address');
    // exact: true porque "Subtotal:" também contém "Total:".
    this.orderDetailsTotal = this.orderDetails
      .locator('tfoot tr')
      .filter({ has: page.getByRole('rowheader', { name: 'Total:', exact: true }) })
      .locator('td');
  }

  async expectLoggedIn(username?: string) {
    await expect(this.navigation).toBeVisible();
    await expect(this.logoutLink).toBeVisible();
    if (username) await expect(this.greeting).toContainText(username);
  }

  async goto() {
    await this.page.goto('/minha-conta/');
    await expect(this.content).toBeVisible();
  }

  async gotoOrders() {
    await this.page.goto('/minha-conta/orders/');
    await expect(this.content).toBeVisible();
  }

  orderLink(orderId: string): Locator {
    return this.page.getByRole('link', { name: `View order number ${orderId}`, exact: true });
  }

  async openOrder(orderId: string) {
    await this.orderLink(orderId).click();
    await this.page.waitForURL(`**/view-order/${orderId}/**`);
  }

  orderDetailsItem(cartName: string): Locator {
    return this.orderDetails.locator('tr').filter({ hasText: cartName });
  }

  order(orderId: string): Locator {
    return this.ordersTable.getByRole('row').filter({ has: this.orderLink(orderId) });
  }

  orderStatus(orderId: string): Locator {
    return this.order(orderId).locator('td.woocommerce-orders-table__cell-order-status');
  }

  /** A célula mostra "R$171,00 de 3 itens"; o valor fica num elemento próprio. */
  orderTotal(orderId: string): Locator {
    return this.order(orderId).locator('td.woocommerce-orders-table__cell-order-total .amount');
  }
}
