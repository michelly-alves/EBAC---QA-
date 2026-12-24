import { test, expect } from '../../src/fixtures/test';
import { buildCustomer } from '../../src/data/customers';
import { secondProduct, showcaseProduct } from '../../src/data/products';
import { placeOrder } from '../../src/flows/purchase';
import { attachScreenshot, attachText } from '../../src/utils/evidence';

// Visitante: a lista do plugin vale para a sessão, e cada teste tem a sua.
test.describe('Lista de desejos', () => {
  test('produto salvo na lista de desejos é comprado a partir dela', async ({
    page,
    productPage,
    wishlistPage,
    checkoutPage,
    orderReceivedPage,
    header,
  }, testInfo) => {
    const product = showcaseProduct;

    await test.step('salvar o produto na lista', async () => {
      await productPage.goto(product.slug);
      await productPage.addToWishlist();
      await expect(header.wishlistCount).toHaveText('1');
    });

    const listedPrice = await test.step('a lista mostra o produto com preço e estoque', async () => {
      await wishlistPage.goto();
      await expect(wishlistPage.items).toHaveCount(1);
      await expect(wishlistPage.stockStatus(product.name)).toHaveText('In Stock');
      return wishlistPage.priceCents(product.name);
    });

    const item = await test.step('"Ver opções" abre o produto, que vai para o carrinho', async () => {
      await wishlistPage.openProductOptions(product.name);
      await expect(page).toHaveURL(new RegExp(`/product/${product.slug}/`));
      const variation = await productPage.selectAvailableVariation();
      await productPage.addToCart();
      // O preço visto na lista é o que vai ser cobrado.
      expect(variation.priceCents).toBe(listedPrice);
      return variation;
    });

    await test.step('finalizar a compra', async () => {
      const orderId = await placeOrder(checkoutPage, orderReceivedPage, buildCustomer());
      await expect(orderReceivedPage.item(item.cartName)).toContainText('× 1');
      await expect(orderReceivedPage.total).toHaveCents(item.priceCents);
      await attachScreenshot(testInfo, page, 'pedido-a-partir-da-lista');
      testInfo.annotations.push({ type: 'pedido', description: orderId });
    });
  });

  test('remover um produto da lista mantém os demais e atualiza o contador', async ({
    productPage,
    wishlistPage,
    header,
  }) => {
    await productPage.goto(showcaseProduct.slug);
    await productPage.addToWishlist();
    await productPage.goto(secondProduct.slug);
    await productPage.addToWishlist();
    await expect(header.wishlistCount).toHaveText('2');

    await wishlistPage.goto();
    await expect(wishlistPage.items).toHaveCount(2);
    await wishlistPage.remove(secondProduct.name);

    await expect(wishlistPage.items).toHaveCount(1);
    await expect(wishlistPage.item(showcaseProduct.name)).toBeVisible();
    await expect(header.wishlistCount).toHaveText('1');
  });

  test(
    'BUG-09: depois de remover um produto da lista, "Ver opções" dos demais deveria abrir o produto',
    { tag: '@bug' },
    async ({ page, productPage, wishlistPage }, testInfo) => {
      await productPage.goto(showcaseProduct.slug);
      await productPage.addToWishlist();
      await productPage.goto(secondProduct.slug);
      await productPage.addToWishlist();
      await wishlistPage.goto();
      const hrefBefore = await wishlistPage.viewOptionsLink(showcaseProduct.name).getAttribute('href');

      await wishlistPage.remove(secondProduct.name);
      const hrefAfter = await wishlistPage.viewOptionsLink(showcaseProduct.name).getAttribute('href');
      await wishlistPage.viewOptionsLink(showcaseProduct.name).click();
      await page.waitForLoadState('domcontentloaded');

      await attachScreenshot(testInfo, page, 'bug09-ver-opcoes-sem-abrir-o-produto');
      await attachText(testInfo, 'bug09-medicao', [
        `Link "Ver opções" antes da remoção: ${hrefBefore}`,
        `Link "Ver opções" depois da remoção: ${hrefAfter}`,
        `Página após o clique: ${page.url()}`,
        `Avisos: ${(await page.getByRole('alert').allInnerTexts()).join(' | ')}`,
      ]);

      await expect
        .soft(page, 'BUG-09: "Ver opções" deveria abrir a página do produto')
        .toHaveURL(new RegExp(`/product/${showcaseProduct.slug}/`));
    },
  );

  test(
    'BUG-10: produto comprado a partir da lista de desejos deveria sair dela',
    { tag: '@bug' },
    async ({ page, productPage, wishlistPage, header }, testInfo) => {
      await productPage.goto(showcaseProduct.slug);
      await productPage.addToWishlist();
      await wishlistPage.goto();
      const href = await wishlistPage.viewOptionsLink(showcaseProduct.name).getAttribute('href');

      await wishlistPage.openProductOptions(showcaseProduct.name);
      const formAction = await productPage.form.getAttribute('action');
      await productPage.selectAvailableVariation();
      await productPage.addToCart();
      await wishlistPage.goto();

      await attachScreenshot(testInfo, page, 'bug10-produto-comprado-continua-na-lista');
      await attachText(testInfo, 'bug10-medicao', [
        `Link "Ver opções" (pede a remoção após a compra): ${href}`,
        `Destino do formulário "Comprar" (sem o pedido de remoção): ${formAction}`,
        `Produtos na lista depois da compra: ${await wishlistPage.items.count()}`,
        `Contador do cabeçalho: ${await header.wishlistCount.innerText()}`,
      ]);

      await expect
        .soft(wishlistPage.item(showcaseProduct.name), 'BUG-10: o produto comprado deveria sair da lista')
        .toHaveCount(0);
    },
  );
});
