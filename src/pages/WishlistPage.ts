import { type Locator, type Page, expect } from '@playwright/test';
import { messages } from '../data/messages';
import { toCents } from '../utils/money';

/** Lista de desejos (plugin YITH Wishlist). */
export class WishlistPage {
  readonly page: Page;
  readonly table: Locator;
  /** Uma linha por produto. Com a lista vazia, o plugin põe uma linha de aviso, que fica de fora. */
  readonly items: Locator;
  readonly removedMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.table = page.locator('table.wishlist_table');
    this.items = this.table.locator('tbody tr[data-row-id]');
    this.removedMessage = page.getByRole('alert').filter({ hasText: messages.wishlist.removed });
  }

  async goto() {
    await this.page.goto('/lista-de-desejos/');
    await expect(this.table).toBeVisible();
  }

  item(productName: string): Locator {
    return this.items.filter({ has: this.page.getByRole('link', { name: productName, exact: true }) });
  }

  price(productName: string): Locator {
    return this.item(productName).locator('td.product-price');
  }

  /** Leitura pontual, para comparar com o preço da variação escolhida depois. */
  async priceCents(productName: string): Promise<number> {
    return toCents(await this.price(productName).innerText());
  }

  stockStatus(productName: string): Locator {
    return this.item(productName).locator('td.product-stock-status');
  }

  /** Botão "Ver opções": produto variável não vai direto ao carrinho, precisa escolher tamanho e cor. */
  viewOptionsLink(productName: string): Locator {
    return this.item(productName).getByRole('link', { name: `Selecione as opções para “${productName}”` });
  }

  /**
   * Abre o produto por "Ver opções" e espera o "load". Antes dele, o script das variações ainda
   * não ligou os botões de tamanho e cor, e escolher a variação não habilita "Comprar".
   */
  async openProductOptions(productName: string) {
    await this.viewOptionsLink(productName).click();
    await this.page.waitForURL('**/product/**');
  }

  async remove(productName: string) {
    await this.item(productName).getByRole('link', { name: 'Remove this product' }).click();
    await expect(this.removedMessage).toBeVisible();
  }
}
