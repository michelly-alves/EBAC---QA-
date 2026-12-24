import { type Locator, type Page } from '@playwright/test';

/** Listagem de produtos do WooCommerce: a vitrine "Comprar" (/produtos/) e o resultado da busca. */
export class ProductListPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly productTitles: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { level: 1 });
    // Escopo em main: o cabeçalho também tem um h3 ("All Categories").
    this.productTitles = page.getByRole('main').getByRole('heading', { level: 3 });
  }

  product(name: string): Locator {
    return this.productTitles.getByRole('link', { name, exact: true });
  }
}
