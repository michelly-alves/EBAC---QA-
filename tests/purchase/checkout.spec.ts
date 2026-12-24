import { test, expect } from '../../src/fixtures/test';
import { buildCustomer } from '../../src/data/customers';
import { messages } from '../../src/data/messages';
import { showcaseProduct } from '../../src/data/products';
import { addAvailableItem } from '../../src/flows/purchase';
import { attachScreenshot, attachText } from '../../src/utils/evidence';
import { linkTargetStatus } from '../../src/utils/links';

test.describe('Checkout - validações', () => {
  test.beforeEach(async ({ productPage, checkoutPage }) => {
    await addAvailableItem(productPage, showcaseProduct.slug);
    await checkoutPage.goto();
    await checkoutPage.expectLoaded();
  });

  test('não finaliza com campos obrigatórios vazios', async ({ page, checkoutPage }) => {
    await checkoutPage.submitExpectingErrors();

    await expect(checkoutPage.errors).toHaveText([
      messages.checkout.required('Nome'),
      messages.checkout.required('Sobrenome'),
      messages.checkout.required('Endereço'),
      messages.checkout.required('Cidade'),
      messages.checkout.invalidPostcode,
      messages.checkout.required('Telefone'),
      messages.checkout.required('Endereço de e-mail'),
      messages.checkout.acceptTerms,
    ]);
    await expect(page).toHaveURL(/\/checkout\/$/);
  });

  test(
    'BUG-03: CEP vazio deveria informar "campo obrigatório", como os demais campos',
    { tag: '@bug' },
    async ({ checkoutPage }, testInfo) => {
      await checkoutPage.submitExpectingErrors();
      await attachScreenshot(testInfo, checkoutPage.errorNotice, 'bug03-mensagens-checkout');

      await expect
        .soft(checkoutPage.errors, 'BUG-03: CEP vazio deveria ter a mensagem de campo obrigatório')
        .toContainText([messages.checkout.required('CEP')], { timeout: 5_000 });
    },
  );

  test('rejeita CEP, telefone e e-mail em formato inválido', async ({ page, checkoutPage }) => {
    await checkoutPage.fillBilling(buildCustomer({ email: 'email-invalido', postcode: 'abc', phone: 'xyz' }));
    await checkoutPage.acceptTerms();
    await checkoutPage.submitExpectingErrors();

    await expect(checkoutPage.errors).toHaveText([
      messages.checkout.invalidPostcode,
      messages.checkout.invalidPhone,
      messages.checkout.invalidEmail,
    ]);
    await expect(page).toHaveURL(/\/checkout\/$/);
  });

  // Um teste com um passo por e-mail: o carrinho é montado uma vez só, e o relatório mostra qual e-mail falhou.
  test('rejeita e-mails malformados sem criar pedido', async ({ page, checkoutPage }) => {
    await checkoutPage.fillBilling(buildCustomer());
    await checkoutPage.acceptTerms();

    for (const email of ['a@b', 'teste@@example.com', 'teste@example', 'teste@exa mple.com']) {
      await test.step(`e-mail "${email}"`, async () => {
        await checkoutPage.email.fill(email);
        await checkoutPage.submitExpectingErrors();

        // Os demais campos são válidos: o e-mail tem de ser o único erro.
        await expect(checkoutPage.errors).toHaveText([messages.checkout.invalidEmail]);
        await expect(page).toHaveURL(/\/checkout\/$/);
      });
    }
  });

  test(
    'BUG-06: checkout deveria limitar o tamanho dos campos, em vez de gravar um nome de 200 caracteres no pedido',
    { tag: '@bug' },
    async ({ checkoutPage, orderReceivedPage }, testInfo) => {
      const longName = 'A'.repeat(200);
      const nameMaxLength = await checkoutPage.firstName.getAttribute('maxlength');

      await checkoutPage.fillBilling(buildCustomer({ firstName: longName }));
      await checkoutPage.selectPayment('Pagamento na entrega');
      await checkoutPage.acceptTerms();
      await checkoutPage.placeOrder();
      const orderId = await orderReceivedPage.orderId();

      const billing = (await orderReceivedPage.billingAddress.innerText()).trim();
      await attachScreenshot(testInfo, orderReceivedPage.billingAddress, 'bug06-endereco-com-nome-gigante');
      await attachText(testInfo, 'bug06-medicao', [
        `Pedido: #${orderId}`,
        `Caracteres enviados no campo Nome: ${longName.length}`,
        `Nome gravado no pedido contém os ${longName.length} caracteres: ${billing.includes(longName)}`,
        `maxlength no campo Nome: ${nameMaxLength}`,
      ]);

      expect
        .soft(billing, 'BUG-06: o nome de 200 caracteres não deveria ser gravado no pedido')
        .not.toContain(longName);
    },
  );
});

test.describe('Checkout - termos e privacidade', () => {
  test.beforeEach(async ({ productPage, checkoutPage }) => {
    await addAvailableItem(productPage, showcaseProduct.slug);
    await checkoutPage.goto();
    await checkoutPage.expectLoaded();
  });

  test('"termos e condições" abre o texto dos termos no próprio checkout', async ({ page, checkoutPage }) => {
    await expect(checkoutPage.termsContent).toBeHidden();

    await checkoutPage.termsLink.click();

    await expect(checkoutPage.termsContent).toBeVisible();
    await expect(checkoutPage.termsContent).not.toBeEmpty();
    await expect(page).toHaveURL(/\/checkout\/$/);
    // O link também aponta para a página dos termos, para quem abre em outra aba.
    expect(await linkTargetStatus(checkoutPage.termsLink)).toBe(200);
  });

  test(
    'BUG-13b: os termos e condições deveriam ter o texto da loja, não texto de preenchimento',
    { tag: '@bug' },
    async ({ checkoutPage }, testInfo) => {
      await checkoutPage.termsLink.click();
      await expect(checkoutPage.termsContent).toBeVisible();
      const terms = (await checkoutPage.termsContent.innerText()).trim();

      await attachScreenshot(testInfo, checkoutPage.termsContent, 'bug13b-termos-de-preenchimento');
      await attachText(testInfo, 'bug13b-medicao', [
        `Começo dos termos exibidos no checkout: ${terms.slice(0, 300)}`,
        `Tamanho do texto: ${terms.length} caracteres`,
      ]);

      expect
        .soft(terms, 'BUG-13b: os termos deveriam ser o texto da loja')
        .not.toContain(messages.checkout.termsPlaceholder);
    },
  );

  test(
    'BUG-12: "política de privacidade" deveria abrir a política, não uma página inexistente',
    { tag: '@bug' },
    async ({ checkoutPage }, testInfo) => {
      const href = await checkoutPage.privacyPolicyLink.getAttribute('href');
      const policy = await checkoutPage.openPrivacyPolicy();
      const status = await linkTargetStatus(checkoutPage.privacyPolicyLink);

      await attachScreenshot(testInfo, policy, 'bug12-politica-de-privacidade');
      await attachText(testInfo, 'bug12-medicao', [
        `Link "política de privacidade": ${href}`,
        `Status HTTP: ${status}`,
        `Título da aba aberta: ${await policy.title()}`,
      ]);

      expect.soft(status, 'BUG-12: a página da política de privacidade deveria existir').toBe(200);
    },
  );
});

test.describe('Checkout - proteção de estoque', () => {
  test('bloqueia a finalização quando o carrinho tem mais unidades do que o estoque', async ({
    productPage,
    cartPage,
    checkoutPage,
  }, testInfo) => {
    const item = await addAvailableItem(productPage, showcaseProduct.slug);
    test.skip(!Number.isFinite(item.stock), 'Variação sem controle de estoque');
    await cartPage.goto();
    await cartPage.forceQuantity(item.cartName, item.stock + 5);

    await cartPage.proceedToCheckout();

    await expect(checkoutPage.cartProblemsMessage).toBeVisible();
    await expect(checkoutPage.backToCartLink).toBeVisible();
    await expect(checkoutPage.placeOrderButton).toHaveCount(0);
    await attachScreenshot(testInfo, checkoutPage.page, 'checkout-bloqueado-acima-do-estoque');
  });
});
