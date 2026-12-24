import { type Locator, type Page, expect } from '@playwright/test';

export class HomePage {
  readonly page: Page;
  readonly featuredHeading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.featuredHeading = page.getByRole('heading', { name: 'Produtos em destaque' });
  }

  async goto() {
    await this.page.goto('/');
    await expect(this.featuredHeading).toBeVisible();
  }

  /**
   * A home tem 3 abas com os mesmos produtos; só uma fica visível.
   * Por isso o título do produto é filtrado por visibilidade.
   */
  productTitle(name: string): Locator {
    return this.page
      .getByRole('heading', { level: 3, name, exact: true })
      .filter({ visible: true })
      .getByRole('link', { name, exact: true });
  }

  async openProduct(name: string) {
    await this.productTitle(name).click();
    await expect(this.page.getByRole('heading', { level: 1, name })).toBeVisible();
  }
}
