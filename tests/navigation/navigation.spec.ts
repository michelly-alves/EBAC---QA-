import { test, expect } from '../../src/fixtures/test';
import { messages } from '../../src/data/messages';
import { showcaseProduct } from '../../src/data/products';
import { attachScreenshot, attachText } from '../../src/utils/evidence';

test.describe('Navegação', () => {
  test('menu "Comprar" abre a vitrine, e a busca encontra e abre o produto', async ({
    page,
    homePage,
    productListPage,
    productPage,
    header,
  }) => {
    const term = 'Jacket';

    await test.step('menu "Comprar" abre a vitrine', async () => {
      await homePage.goto();
      await header.menuLink('Comprar').click();
      await expect(page).toHaveURL(/\/produtos\/$/);
      await expect(productListPage.heading).toHaveText(/produtos/i);
      // A vitrine é alfabética, 9 por página: o produto do fluxo não está na primeira.
      await expect(productListPage.productTitles.first()).toBeVisible();
    });

    await test.step(`busca por "${term}" lista o produto`, async () => {
      await header.search(term);
      await expect(page).toHaveURL(new RegExp(`[?&]s=${term}`));
      await expect(productListPage.heading).toHaveText(messages.search.resultsHeading(term));
      await expect(productListPage.product(showcaseProduct.name)).toBeVisible();
    });

    await test.step('o resultado abre a página do produto', async () => {
      await productListPage.product(showcaseProduct.name).click();
      await expect(page).toHaveURL(new RegExp(`/product/${showcaseProduct.slug}/`));
      await expect(productPage.title).toHaveText(showcaseProduct.name);
    });
  });

  test(
    'BUG-08: "Categorias" e "Mais vendidos", no menu principal, deveriam levar a uma página',
    { tag: '@bug' },
    async ({ page, homePage, header }, testInfo) => {
      await homePage.goto();

      // Evidência: destino de cada item do menu e o submenu "Home", com as páginas de demonstração do tema.
      const topLevel = header.menu.locator('ul.megamenu > li > a');
      const items = await topLevel.evaluateAll((links) =>
        links.map((a) => `${(a.textContent ?? '').trim()} → ${a.getAttribute('href')}`),
      );
      const homeSubmenu = await header.menu
        .locator('ul.megamenu > li')
        .filter({ has: page.getByRole('link', { name: 'Home', exact: true }) })
        .locator('.sub-menu a')
        .allTextContents();
      await attachScreenshot(testInfo, header.menu, 'bug08-menu-principal');
      await attachText(testInfo, 'bug08-medicao', [
        'Itens do menu principal e destino:',
        ...items.map((i) => `  - ${i}`),
        `Submenu "Home": ${homeSubmenu.map((t) => t.trim()).join(', ')}`,
      ]);

      for (const name of ['Categorias', 'Mais vendidos']) {
        await expect
          .soft(header.menuLink(name), `BUG-08: "${name}" deveria levar a uma página`)
          .not.toHaveAttribute('href', '#');
      }
    },
  );
});
