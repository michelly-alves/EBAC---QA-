import { test, expect } from '../../src/fixtures/test';
import { messages } from '../../src/data/messages';
import { showcaseProduct, soldOutVariationProduct } from '../../src/data/products';

test.describe('Página de produto', () => {
  test('exige escolher tamanho e cor antes de adicionar ao carrinho', async ({ productPage, cartPage }) => {
    await productPage.goto(showcaseProduct.slug);
    await expect(productPage.addToCartButton).toHaveClass(/wc-variation-selection-needed/);

    expect(await productPage.addToCartExpectingDialog()).toBe(messages.product.selectVariation);

    await cartPage.goto();
    await expect(cartPage.emptyState).toBeVisible();
  });

  test('bloqueia a compra de variação fora de estoque', async ({ productPage, cartPage }) => {
    await productPage.goto(soldOutVariationProduct.slug);
    const soldOut = (await productPage.variations()).find((v) => !v.is_in_stock);
    test.skip(!soldOut, 'Nenhuma variação esgotada no momento — o estoque do ambiente mudou');

    await productPage.selectVariation(soldOut!.attributes.attribute_size, soldOut!.attributes.attribute_color);
    await expect(productPage.availability).toHaveText(messages.product.outOfStock);
    await expect(productPage.addToCartButton).toHaveClass(/wc-variation-is-unavailable/);

    expect(await productPage.addToCartExpectingDialog()).toBe(messages.product.variationUnavailable);

    await cartPage.goto();
    await expect(cartPage.emptyState).toBeVisible();
  });
});
