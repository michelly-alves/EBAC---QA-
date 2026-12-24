import { test, expect } from '../../src/fixtures/test';
import { buildCustomer } from '../../src/data/customers';
import { messages } from '../../src/data/messages';
import { showcaseProduct } from '../../src/data/products';
import { addAvailableItem, placeOrder } from '../../src/flows/purchase';
import { CheckoutPage } from '../../src/pages/CheckoutPage';
import { OrderReceivedPage } from '../../src/pages/OrderReceivedPage';
import { ProductPage } from '../../src/pages/ProductPage';
import { attachScreenshot } from '../../src/utils/evidence';

test.describe('Meus pedidos', () => {
  test('pedido do cliente logado aparece em Meus Pedidos com os mesmos dados do checkout', async ({
    newCustomer,
    productPage,
    checkoutPage,
    orderReceivedPage,
    myAccountPage,
  }, testInfo) => {
    const item = await addAvailableItem(productPage, showcaseProduct.slug);
    const address = buildCustomer({ email: newCustomer.email });

    const orderId = await test.step('finalizar a compra logado', async () => {
      const id = await placeOrder(checkoutPage, orderReceivedPage, address);
      await expect(orderReceivedPage.email).toHaveText(newCustomer.email);
      await expect(orderReceivedPage.total).toHaveCents(item.priceCents);
      return id;
    });

    testInfo.annotations.push({ type: 'pedido', description: orderId });

    await test.step('pedido listado em Meus Pedidos', async () => {
      await myAccountPage.gotoOrders();
      await expect(myAccountPage.order(orderId)).toBeVisible();
      await expect(myAccountPage.orderStatus(orderId)).toHaveText(messages.order.waitingStatus);
      await expect(myAccountPage.orderTotal(orderId)).toHaveCents(item.priceCents);
    });

    await test.step('detalhe do pedido confere com o que foi comprado', async () => {
      await myAccountPage.openOrder(orderId);
      await expect(myAccountPage.orderSummary).toHaveText(
        messages.order.summary(orderId, messages.order.waitingStatus),
      );
      await expect(myAccountPage.orderDetailsItem(item.cartName)).toContainText('× 1');
      await expect(myAccountPage.orderDetailsTotal).toHaveCents(item.priceCents);
      await expect(myAccountPage.orderBillingAddress).toContainText(address.address);
      await expect(myAccountPage.orderBillingAddress).toContainText(newCustomer.email);
    });
  });

  // Caracteriza o comportamento atual do WooCommerce: pedido de visitante não é vinculado
  // automaticamente a uma conta pelo e-mail (só após confirmação). Se a regra mudar (vínculo
  // automático), este teste quebra e avisa que a premissa do checkout mudou.
  test('pedido feito como visitante não aparece em Meus Pedidos de conta com o mesmo e-mail', async ({
    newCustomer,
    guestPage,
    myAccountPage,
  }, testInfo) => {
    const orderId = await test.step('visitante (sessão deslogada) compra usando o e-mail da conta', async () => {
      await addAvailableItem(new ProductPage(guestPage), showcaseProduct.slug);
      const id = await placeOrder(
        new CheckoutPage(guestPage),
        new OrderReceivedPage(guestPage),
        buildCustomer({ email: newCustomer.email }),
        'Pagamento na entrega',
      );
      await attachScreenshot(testInfo, guestPage, 'pedido-do-visitante');
      return id;
    });

    testInfo.annotations.push({ type: 'pedido', description: orderId });

    await test.step('a conta com o mesmo e-mail não enxerga o pedido', async () => {
      await myAccountPage.gotoOrders();
      await expect(myAccountPage.orderLink(orderId)).toHaveCount(0);
      await expect(myAccountPage.confirmEmailNotice).toBeVisible();
      await expect(myAccountPage.confirmEmailLink).toBeVisible();
      await attachScreenshot(testInfo, myAccountPage.page, 'meus-pedidos-da-conta-sem-o-pedido');
    });
  });
});
