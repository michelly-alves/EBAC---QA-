import { test, expect } from '../../src/fixtures/test';
import { messages } from '../../src/data/messages';
import { secondProduct, showcaseProduct } from '../../src/data/products';
import { addAvailableItem } from '../../src/flows/purchase';
import { type SelectedVariation } from '../../src/pages/ProductPage';
import { attachScreenshot, attachText } from '../../src/utils/evidence';
import { formatBRL } from '../../src/utils/money';

test.describe('Carrinho', () => {
  let item: SelectedVariation;

  test.beforeEach(async ({ productPage, cartPage }) => {
    item = await addAvailableItem(productPage, showcaseProduct.slug, 3);
    await cartPage.goto();
    await expect(cartPage.item(item.cartName)).toBeVisible();
  });

  test('aumentar a quantidade pelo botão + habilita "Update Cart", que recalcula subtotal e total', async ({
    cartPage,
  }) => {
    // Sem nada alterado, não há o que atualizar.
    await expect(cartPage.updateCartButton).toBeDisabled();

    await cartPage.incrementOnceAndUpdate(item.cartName);

    await expect(cartPage.quantityInput(item.cartName)).toHaveValue('2');
    await expect(cartPage.lineSubtotal(item.cartName)).toHaveCents(item.priceCents * 2);
    await expect(cartPage.total).toHaveCents(item.priceCents * 2);
  });

  test('diminuir a quantidade pelo botão − e atualizar recalcula subtotal e total', async ({ cartPage }) => {
    await cartPage.changeQuantity(item.cartName, 2);
    await expect(cartPage.total).toHaveCents(item.priceCents * 2);

    await cartPage.decrementOnceAndUpdate(item.cartName);

    await expect(cartPage.quantityInput(item.cartName)).toHaveValue('1');
    await expect(cartPage.lineSubtotal(item.cartName)).toHaveCents(item.priceCents);
    await expect(cartPage.total).toHaveCents(item.priceCents);
  });

  test(
    'BUG-05: o primeiro clique em "+" deveria atualizar o carrinho como os seguintes',
    { tag: '@bug' },
    async ({ page, cartPage }, testInfo) => {
      const plusButton = cartPage.plusButton(item.cartName);
      const expectedSubtotal = item.priceCents * 2;
      // Evidência: o 1º clique dispara ou não o POST de atualização (janela de 5s).
      const autoUpdate = page
        .waitForRequest((r) => r.method() === 'POST' && r.url().includes('/carrinho'), { timeout: 5_000 })
        .then(
          () => 'sim',
          () => 'não',
        );

      await plusButton.click();
      await expect(cartPage.quantityInput(item.cartName)).toHaveValue('2');
      // toHaveCents relê o valor: se o carrinho se atualizar sozinho (bug corrigido), o subtotal chega a preço × 2 na janela.
      await expect
        .soft(cartPage.lineSubtotal(item.cartName), 'BUG-05: o 1º clique em "+" deveria atualizar o subtotal')
        .toHaveCents(expectedSubtotal, { timeout: 5_000 });
      const subtotalAfterFirstClick = await cartPage.lineSubtotalCents(item.cartName);
      await attachScreenshot(testInfo, cartPage.item(item.cartName), 'bug05-qtd-2-subtotal-de-1');

      // Contraste: o segundo clique atualiza sozinho, sem "Update Cart".
      await cartPage.waitForCartUpdate(() => plusButton.click());
      const subtotalAfterSecondClick = await cartPage.lineSubtotalCents(item.cartName);
      await attachText(testInfo, 'bug05-medicao', [
        `Preço unitário: ${formatBRL(item.priceCents)}`,
        `1º clique em "+": quantidade 2, update automático: ${await autoUpdate}, subtotal ${formatBRL(subtotalAfterFirstClick)} (esperado ${formatBRL(expectedSubtotal)})`,
        `2º clique em "+": quantidade 3, update automático, subtotal ${formatBRL(subtotalAfterSecondClick)}`,
      ]);
    },
  );

  test('com dois produtos, o total é a soma das linhas e é recalculado ao remover um', async ({
    productPage,
    cartPage,
    header,
  }) => {
    const second = await addAvailableItem(productPage, secondProduct.slug);
    await cartPage.goto();

    await expect(cartPage.items).toHaveCount(2);
    await expect(cartPage.lineSubtotal(item.cartName)).toHaveCents(item.priceCents);
    await expect(cartPage.lineSubtotal(second.cartName)).toHaveCents(second.priceCents);
    await expect(cartPage.subtotal).toHaveCents(item.priceCents + second.priceCents);
    await expect(cartPage.total).toHaveCents(item.priceCents + second.priceCents);
    // O cabeçalho mostra o mesmo carrinho que a tabela.
    await expect(header.miniCartCount).toHaveText('2');
    await expect(header.miniCartTotal).toHaveCents(item.priceCents + second.priceCents);

    await cartPage.removeItem(item.cartName);

    await expect(cartPage.items).toHaveCount(1);
    await expect(cartPage.item(second.cartName)).toBeVisible();
    await expect(cartPage.total).toHaveCents(second.priceCents);
  });

  test(
    'BUG-07: mini carrinho deveria acompanhar a alteração de quantidade feita no carrinho',
    { tag: '@bug' },
    async ({ page, cartPage, header }, testInfo) => {
      const expectedTotal = item.priceCents * 2;
      await cartPage.changeQuantity(item.cartName, 2);
      await expect(cartPage.total).toHaveCents(expectedTotal);

      // toHaveCents relê o valor: se o mini carrinho se atualizar sozinho (bug corrigido), chega ao novo total na janela.
      await expect
        .soft(header.miniCartTotal, 'BUG-07: o mini carrinho deveria mostrar o total novo')
        .toHaveCents(expectedTotal, { timeout: 5_000 });
      const miniCartBeforeReload = (await header.miniCart.innerText()).replace(/\s+/g, ' ').trim();
      await attachScreenshot(testInfo, page, 'bug07-mini-carrinho-desatualizado');

      // Contraste: ao recarregar, o mini carrinho mostra o valor certo. O servidor está correto; só a tela não.
      await cartPage.goto();
      await expect(header.miniCartTotal).toHaveCents(expectedTotal);
      await attachText(testInfo, 'bug07-medicao', [
        `Total na tabela do carrinho: ${formatBRL(expectedTotal)}`,
        `Mini carrinho 5s após alterar a quantidade para 2: ${miniCartBeforeReload}`,
        `Mini carrinho após recarregar a página: ${(await header.miniCart.innerText()).replace(/\s+/g, ' ').trim()}`,
      ]);
    },
  );

  test('remover o item esvazia o carrinho e oferece desfazer', async ({ cartPage }) => {
    await cartPage.removeItem(item.cartName);

    const productName = item.cartName.split(' - ')[0];
    await expect(cartPage.notice).toContainText(messages.cart.removed(productName));
    await expect(cartPage.notice.getByRole('link', { name: 'Desfazer?' })).toBeVisible();
    await expect(cartPage.emptyState).toBeVisible();

    await cartPage.notice.getByRole('link', { name: 'Desfazer?' }).click();
    await expect(cartPage.items).toHaveCount(1);
    await expect(cartPage.item(item.cartName)).toBeVisible();
  });

  test('não aceita quantidade acima do estoque disponível', async ({ cartPage }) => {
    test.skip(!Number.isFinite(item.stock), 'Variação sem controle de estoque');
    const input = cartPage.quantityInput(item.cartName);

    await expect(input).toHaveAttribute('max', String(item.stock));
    await input.fill(String(item.stock + 1));
    await cartPage.updateCartButton.click();

    // Validação nativa do navegador impede o envio: a quantidade salva continua 1.
    // Confere o estado da validação, não o texto: o texto é do navegador e muda com o idioma do sistema.
    expect(await input.evaluate((el: HTMLInputElement) => el.validity.rangeOverflow)).toBe(true);
    await expect(cartPage.total).toHaveCents(item.priceCents);
  });

  test(
    'BUG-04: carrinho não deveria salvar quantidade acima do estoque nem dizer "Carrinho atualizado."',
    { tag: '@bug' },
    async ({ page, cartPage, header }, testInfo) => {
      test.skip(!Number.isFinite(item.stock), 'Variação sem controle de estoque');

      const requested = item.stock + 5;
      await cartPage.forceQuantity(item.cartName, requested);

      await expect(cartPage.errorNotice).toContainText(messages.cart.insufficientStock);
      const alertMessages = await cartPage.alerts.allInnerTexts();
      const savedQuantity = Number(await cartPage.quantityInput(item.cartName).inputValue());
      const total = await cartPage.totalCents();
      await attachScreenshot(testInfo, page, 'bug04-mensagens-contraditorias');
      await attachText(testInfo, 'bug04-medicao', [
        `Estoque da variação: ${item.stock}`,
        `Quantidade enviada: ${requested}`,
        `Quantidade salva no carrinho: ${savedQuantity}`,
        `Total do carrinho: ${formatBRL(total)}`,
        `Mini carrinho: ${(await header.miniCart.innerText()).replace(/\s+/g, ' ').trim()}`,
        'Mensagens exibidas:',
        ...alertMessages.map((m) => `  - ${m.replace(/\s+/g, ' ').trim()}`),
      ]);

      // Duas asserções soft: o relatório mostra as duas falhas, não só a primeira.
      expect
        .soft(alertMessages.join('\n'), 'BUG-04: não deveria dizer "Carrinho atualizado." acima do estoque')
        .not.toContain(messages.cart.updated);
      expect
        .soft(savedQuantity, 'BUG-04: a quantidade salva não deveria passar do estoque')
        .toBeLessThanOrEqual(item.stock);
    },
  );

  test('não aceita quantidade negativa', async ({ cartPage }) => {
    const input = cartPage.quantityInput(item.cartName);

    await input.fill('-1');
    await cartPage.updateCartButton.click();

    // O campo tem min=0 (0 remove o item); negativo é bloqueado pela validação nativa.
    expect(await input.evaluate((el: HTMLInputElement) => el.validity.rangeUnderflow)).toBe(true);
    await expect(cartPage.total).toHaveCents(item.priceCents);
  });

  test('cupom inexistente é recusado e o total não muda', async ({ cartPage }) => {
    const code = 'CUPOMINEXISTENTE';

    await cartPage.applyCoupon(code);

    await expect(cartPage.couponMessage(code)).toContainText(messages.cart.nonexistentCoupon(code));
    await expect(cartPage.total).toHaveCents(item.priceCents);
  });

  test('cupom vazio pede o código e o total não muda', async ({ cartPage }) => {
    await cartPage.applyCoupon('');

    await expect(cartPage.couponError).toHaveText(messages.cart.couponRequired);
    await expect(cartPage.total).toHaveCents(item.priceCents);
  });

  // Mesmo fluxo do teste acima, mas asserção sobre o IDIOMA da mensagem (i18n incompleto do tema).
  // Rastreado à parte do cadastro (BUG-02a) para que a correção de uma apareça sem a outra.
  test(
    'BUG-02b: mensagem de cupom inexistente deveria estar em português',
    { tag: '@bug' },
    async ({ cartPage }, testInfo) => {
      const code = 'CUPOMINEXISTENTE';
      await cartPage.applyCoupon(code);

      const alert = cartPage.couponMessage(code);
      await expect(alert).toBeVisible();
      const shown = (await alert.innerText()).trim();

      await attachScreenshot(testInfo, alert, 'bug02b-mensagem-em-ingles');
      await attachText(testInfo, 'bug02b-mensagem', [`Mensagem exibida: ${shown}`]);

      expect.soft(shown, 'BUG-02b: a mensagem deveria estar em português').toContain('não existe');
    },
  );
});

test.describe('Carrinho vazio', () => {
  test('carrinho vazio avisa na tela e no mini carrinho do cabeçalho', async ({ cartPage, header }) => {
    await cartPage.goto();

    await expect(cartPage.emptyState).toBeVisible();
    await expect(cartPage.items).toHaveCount(0);
    await expect(header.miniCartCount).toHaveText('0');
    await expect(header.miniCartTotal).toHaveCents(0);

    await header.openMiniCart();
    await expect(header.miniCartContent).toContainText(messages.cart.miniCartEmpty);
  });
});
