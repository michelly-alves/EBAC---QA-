import { test, expect } from '../../src/fixtures/test';
import { buildCustomer } from '../../src/data/customers';
import { messages } from '../../src/data/messages';
import { showcaseProduct } from '../../src/data/products';
import { attachScreenshot } from '../../src/utils/evidence';

test.describe('Jornada de compra', { tag: '@smoke' }, () => {
  test('visitante compra um produto da vitrine até o pedido recebido', async ({
    page,
    homePage,
    productPage,
    cartPage,
    checkoutPage,
    orderReceivedPage,
    header,
  }, testInfo) => {
    const finalQuantity = 2;
    const customer = buildCustomer();
    const capture = (name: string) => attachScreenshot(testInfo, page, name);

    await test.step('1. Acessar a página inicial', async () => {
      await homePage.goto();
      await expect(homePage.productTitle(showcaseProduct.name)).toBeVisible();
    });

    await test.step('2. Escolher um produto da vitrine', async () => {
      await homePage.openProduct(showcaseProduct.name);
      await expect(page).toHaveURL(new RegExp(`/product/${showcaseProduct.slug}/`));
    });

    const variation = await test.step('3. Adicionar o produto ao carrinho', async () => {
      const v = await productPage.selectAvailableVariation(finalQuantity);
      await productPage.addToCart();
      await expect(header.miniCartTotal).toHaveCents(v.priceCents);
      await expect(header.miniCartCount).toHaveText('1');
      await capture('03-produto-adicionado');
      return v;
    });

    await test.step('4. Acessar a tela de carrinho', async () => {
      await cartPage.goto();
      await expect(cartPage.item(variation.cartName)).toBeVisible();
      await expect(cartPage.quantityInput(variation.cartName)).toHaveValue('1');
      await expect(cartPage.unitPrice(variation.cartName)).toHaveCents(variation.priceCents);
      await expect(cartPage.total).toHaveCents(variation.priceCents);
    });

    await test.step(`5. Alterar a quantidade do item para ${finalQuantity}`, async () => {
      await cartPage.changeQuantity(variation.cartName, finalQuantity);
      await expect(cartPage.quantityInput(variation.cartName)).toHaveValue(String(finalQuantity));
      await expect(cartPage.lineSubtotal(variation.cartName)).toHaveCents(variation.priceCents * finalQuantity);
      await expect(cartPage.total).toHaveCents(variation.priceCents * finalQuantity);
      await capture('05-carrinho-quantidade-alterada');
    });

    await test.step('6. Seguir para o checkout', async () => {
      await cartPage.proceedToCheckout();
      await checkoutPage.expectLoaded();
      await expect(checkoutPage.reviewItem(variation.cartName)).toContainText(`× ${finalQuantity}`);
      await expect(checkoutPage.reviewTotal).toHaveCents(variation.priceCents * finalQuantity);
    });

    const orderNumber = await test.step('7. Finalizar o pedido (Transferência bancária)', async () => {
      await checkoutPage.fillBilling(customer);
      await checkoutPage.selectPayment('Transferência bancária');
      await checkoutPage.acceptTerms();
      await capture('07a-checkout-preenchido');
      await checkoutPage.placeOrder();

      await expect(orderReceivedPage.heading).toBeVisible();
      await expect(orderReceivedPage.thankYou).toHaveText(messages.order.received);
      await expect(orderReceivedPage.orderNumber).toHaveText(/^\d+$/);
      await expect(orderReceivedPage.paymentMethod).toHaveText('Transferência bancária');
      await expect(orderReceivedPage.total).toHaveCents(variation.priceCents * finalQuantity);
      await expect(orderReceivedPage.item(variation.cartName)).toContainText(`× ${finalQuantity}`);
      await expect(orderReceivedPage.billingAddress).toContainText(customer.address);
      await expect(orderReceivedPage.billingAddress).toContainText(customer.postcode);
      await capture('07b-pedido-recebido');
      return orderReceivedPage.orderId();
    });

    await test.step('Pós-condição: carrinho foi esvaziado', async () => {
      await cartPage.goto();
      await expect(cartPage.emptyState).toBeVisible();
    });

    testInfo.annotations.push({ type: 'pedido', description: orderNumber });
  });
});
