import { type Locator, type Page, expect } from '@playwright/test';

/** Cabeçalho comum a todas as páginas: menu, busca, mini carrinho e lista de desejos. */
export class Header {
  readonly miniCart: Locator;
  /** Valor total exibido no mini carrinho ("Cart : R$84,00"). */
  readonly miniCartTotal: Locator;
  /** Quantidade de unidades no carrinho (soma das quantidades, não de produtos distintos). */
  readonly miniCartCount: Locator;
  /** Conteúdo que abre ao clicar no mini carrinho. */
  readonly miniCartContent: Locator;
  /** Contador de produtos na lista de desejos. Atualiza por AJAX, pouco depois de salvar. */
  readonly wishlistCount: Locator;
  readonly menu: Locator;
  /**
   * Busca das páginas internas. Na home, a busca fica num modal aberto por um botão de ícone
   * sem nome acessível (ver Observações no README); por isso os testes buscam a partir da vitrine.
   */
  readonly searchBox: Locator;
  readonly searchButton: Locator;

  constructor(page: Page) {
    const banner = page.getByRole('banner');
    this.miniCart = banner.getByRole('button', { name: /Cart :/ });
    this.miniCartTotal = this.miniCart.locator('.amount');
    this.miniCartCount = this.miniCart.locator('.mini-cart-items');
    this.miniCartContent = banner.locator('.mini_cart_content');
    this.wishlistCount = banner.locator('a.wishlist-icon .count_wishlist');
    this.menu = banner.getByRole('navigation');
    this.searchBox = banner.getByRole('textbox', { name: 'Enter your search ...' });
    this.searchButton = banner.getByRole('button', { name: 'Search' });
  }

  /**
   * Alguns itens têm um ícone cujo glifo vem do CSS e entra no começo do nome acessível
   * (o de "Comprar" é um fone de ouvido). Por isso a âncora fica só no fim do nome.
   */
  menuLink(name: string): Locator {
    return this.menu.getByRole('link', { name: new RegExp(`${name}$`) });
  }

  async search(term: string) {
    await this.searchBox.fill(term);
    await this.searchButton.click();
  }

  async openMiniCart() {
    await this.miniCart.click();
    await expect(this.miniCartContent).toBeVisible();
  }
}
