import { test, expect } from '../../src/fixtures/test';
import { buildCustomer } from '../../src/data/customers';
import { messages } from '../../src/data/messages';
import { showcaseProduct } from '../../src/data/products';
import { addAvailableItem, placeOrder } from '../../src/flows/purchase';
import { type PaymentMethod } from '../../src/pages/CheckoutPage';

const methods: PaymentMethod[] = ['Cheque', 'Pagamento na entrega'];

test.describe('Checkout - métodos de pagamento', () => {
  for (const method of methods) {
    test(`finaliza pedido com "${method}" e registra o método escolhido`, async ({
      productPage,
      checkoutPage,
      orderReceivedPage,
    }, testInfo) => {
      const item = await addAvailableItem(productPage, showcaseProduct.slug);

      const orderId = await placeOrder(checkoutPage, orderReceivedPage, buildCustomer(), method);

      await expect(orderReceivedPage.thankYou).toHaveText(messages.order.received);
      await expect(orderReceivedPage.paymentMethod).toHaveText(method);
      await expect(orderReceivedPage.orderTotals).toContainText(method);
      await expect(orderReceivedPage.total).toHaveCents(item.priceCents);
      testInfo.annotations.push({ type: 'pedido', description: orderId });
    });
  }
});
