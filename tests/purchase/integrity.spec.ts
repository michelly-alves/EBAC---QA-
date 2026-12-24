import { test, expect } from '../../src/fixtures/test';
import { buildCustomer } from '../../src/data/customers';
import { showcaseProduct } from '../../src/data/products';
import { addAvailableItem, placeOrder } from '../../src/flows/purchase';
import { attachText } from '../../src/utils/evidence';

test.describe('Integridade transacional', () => {
  test('a compra dá baixa no estoque da variação', async ({
    productPage,
    cartPage,
    checkoutPage,
    orderReceivedPage,
  }, testInfo) => {
    const quantity = 2;
    const item = await addAvailableItem(productPage, showcaseProduct.slug, quantity);
    test.skip(!Number.isFinite(item.stock), 'Variação sem controle de estoque');
    await cartPage.goto();
    await cartPage.changeQuantity(item.cartName, quantity);

    const orderId = await placeOrder(checkoutPage, orderReceivedPage, buildCustomer());

    await productPage.goto(showcaseProduct.slug);
    const stockAfter = await productPage.variationStock(item.size, item.color);
    await attachText(testInfo, 'baixa-de-estoque', [
      `Pedido: #${orderId}`,
      `Variação: ${item.size}/${item.color}`,
      `Estoque antes: ${item.stock}`,
      `Unidades compradas: ${quantity}`,
      `Estoque depois: ${stockAfter}`,
    ]);

    expect(stockAfter).toBeLessThanOrEqual(item.stock - quantity);
  });

  test('duplo clique em "Comprar" adiciona apenas um item ao carrinho', async ({ productPage, cartPage }) => {
    await productPage.goto(showcaseProduct.slug);
    const item = await productPage.selectAvailableVariation(2);
    await productPage.addToCartDoubleClick();

    await cartPage.goto();
    await expect(cartPage.item(item.cartName)).toHaveCount(1);
    await expect(cartPage.quantityInput(item.cartName)).toHaveValue('1');
  });

  test('duplo clique em "Finalizar compra" cria apenas um pedido', async ({
    page,
    newCustomer,
    productPage,
    checkoutPage,
    orderReceivedPage,
    myAccountPage,
  }) => {
    await addAvailableItem(productPage, showcaseProduct.slug);
    await checkoutPage.goto();
    await checkoutPage.expectLoaded();
    await checkoutPage.fillBilling(buildCustomer({ email: newCustomer.email }));
    await checkoutPage.selectPayment('Pagamento na entrega');
    await checkoutPage.acceptTerms();

    await Promise.all([
      page.waitForURL('**/checkout/order-received/**'),
      checkoutPage.placeOrderButton.dblclick({ delay: 50 }).catch(() => undefined),
    ]);
    await expect(orderReceivedPage.heading).toBeVisible();

    await myAccountPage.gotoOrders();
    await expect(myAccountPage.orderRows).toHaveCount(1);
  });
});
