import { test, expect } from '../../src/fixtures/test';
import { buildCustomer } from '../../src/data/customers';
import { messages } from '../../src/data/messages';
import { showcaseProduct } from '../../src/data/products';
import { addAvailableItem, placeOrder } from '../../src/flows/purchase';
import { type PaymentMethod } from '../../src/pages/CheckoutPage';
import { attachScreenshot, attachText } from '../../src/utils/evidence';

const methods: PaymentMethod[] = ['Cheque', 'Pagamento na entrega'];

test.describe('Checkout - métodos de pagamento', () => {
  test('vem com "Transferência bancária" marcada e mostra só a instrução da forma escolhida', async ({
    productPage,
    checkoutPage,
  }) => {
    await addAvailableItem(productPage, showcaseProduct.slug);
    await checkoutPage.goto();
    await checkoutPage.expectLoaded();
    await expect(checkoutPage.paymentMethod('Transferência bancária')).toBeChecked();

    // Termina na forma padrão: confere também a volta para ela.
    const all: PaymentMethod[] = ['Cheque', 'Pagamento na entrega', 'Transferência bancária'];
    for (const chosen of all) {
      await test.step(`escolher "${chosen}"`, async () => {
        await checkoutPage.selectPayment(chosen);
        await expect(checkoutPage.paymentInstructions(chosen)).toBeVisible();
        await expect(checkoutPage.paymentInstructions(chosen)).toContainText(
          messages.checkout.paymentInstructions[chosen],
        );
        for (const other of all.filter((m) => m !== chosen)) {
          await expect(checkoutPage.paymentInstructions(other)).toBeHidden();
        }
      });
    }
  });

  test(
    'BUG-13a: as instruções de pagamento deveriam trazer os dados reais da loja, não os de modelo',
    { tag: '@bug' },
    async ({ page, productPage, checkoutPage, orderReceivedPage }, testInfo) => {
      await addAvailableItem(productPage, showcaseProduct.slug);
      await checkoutPage.goto();
      await checkoutPage.expectLoaded();

      await checkoutPage.selectPayment('Cheque');
      const cheque = checkoutPage.paymentInstructions('Cheque');
      await expect(cheque).toBeVisible();
      const chequeText = (await cheque.innerText()).trim();
      await attachScreenshot(testInfo, cheque, 'bug13a-instrucao-do-cheque');

      await checkoutPage.fillBilling(buildCustomer());
      await checkoutPage.selectPayment('Transferência bancária');
      await checkoutPage.acceptTerms();
      await checkoutPage.placeOrder();
      const orderId = await orderReceivedPage.orderId();
      testInfo.annotations.push({ type: 'pedido', description: orderId });
      await attachScreenshot(testInfo, page, 'bug13a-pedido-recebido-sem-dados-bancarios');
      await attachText(testInfo, 'bug13a-medicao', [
        `Instrução do cheque no checkout: ${chequeText}`,
        `Pedido com transferência bancária: #${orderId}`,
        `Seções de dados bancários no "Pedido recebido": ${await orderReceivedPage.bankDetails.count()}`,
      ]);

      // Duas asserções soft: o relatório mostra as duas falhas, e cada correção aparece sem depender da outra.
      expect
        .soft(chequeText, 'BUG-13a: a instrução do cheque deveria ter o endereço da loja')
        .not.toContain(messages.checkout.chequeTemplateAddress);
      // A página já carregou com o pedido: 5 s bastam, sem esperar o timeout padrão de 20 s.
      await expect
        .soft(orderReceivedPage.bankDetails, 'BUG-13a: o "Pedido recebido" deveria mostrar os dados bancários')
        .toBeVisible({ timeout: 5_000 });
    },
  );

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
