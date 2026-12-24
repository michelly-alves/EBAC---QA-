import { type Locator, type Page, expect } from '@playwright/test';
import { messages } from '../data/messages';

/** Variação como o WooCommerce a publica no atributo data-product_variations. */
export type Variation = {
  variation_id: number;
  attributes: { attribute_size: string; attribute_color: string };
  is_in_stock: boolean;
  is_purchasable: boolean;
  max_qty: number | '';
  display_price: number;
};

export type SelectedVariation = {
  size: string;
  color: string;
  priceCents: number;
  stock: number;
  /** Nome como aparece no carrinho/pedido: "Produto - M, Red". */
  cartName: string;
};

export class ProductPage {
  readonly page: Page;
  readonly title: Locator;
  readonly form: Locator;
  readonly sizeGroup: Locator;
  readonly colorGroup: Locator;
  readonly addToCartButton: Locator;
  readonly variationId: Locator;
  readonly availability: Locator;
  readonly successMessage: Locator;
  readonly addToWishlistLink: Locator;
  readonly browseWishlistLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = page.getByRole('heading', { level: 1 });
    this.form = page.locator('form.variations_form');
    this.sizeGroup = this.form.getByRole('radiogroup', { name: 'Size' });
    this.colorGroup = this.form.getByRole('radiogroup', { name: 'Color' });
    this.addToCartButton = this.form.getByRole('button', { name: 'Comprar' });
    // Campo oculto: o WooCommerce grava nele o id da variação quando tamanho e cor formam uma combinação válida.
    this.variationId = this.form.locator('input[name="variation_id"]');
    this.availability = page.locator('.woocommerce-variation-availability');
    this.successMessage = page.locator('.woocommerce-message[role="alert"]');
    const summary = page.locator('.summary');
    this.addToWishlistLink = summary.getByRole('link', { name: 'Add to wishlist' });
    this.browseWishlistLink = summary.getByRole('link', { name: 'Browse wishlist' });
  }

  async goto(slug: string) {
    await this.page.goto(`/product/${slug}/`);
    await expect(this.form).toBeVisible();
  }

  async productName(): Promise<string> {
    return (await this.title.innerText()).trim();
  }

  /** Lê as variações direto do JSON que o próprio WooCommerce usa para montar a tela. */
  async variations(): Promise<Variation[]> {
    const raw = await this.form.getAttribute('data-product_variations');
    if (!raw) throw new Error('Produto sem data-product_variations: não é um produto variável?');
    return JSON.parse(raw) as Variation[];
  }

  /**
   * Escolhe a primeira variação com estoque suficiente para `minStock` unidades.
   * O ambiente é compartilhado: fixar "M/Red" quebraria o teste quando o estoque acabasse.
   */
  async selectAvailableVariation(minStock = 1): Promise<SelectedVariation> {
    const name = await this.productName();
    const available = (await this.variations()).find(
      (v) => v.is_in_stock && v.is_purchasable && (v.max_qty === '' || v.max_qty >= minStock),
    );
    if (!available) throw new Error(`Nenhuma variação de "${name}" com ${minStock}+ unidades em estoque`);

    const { attribute_size: size, attribute_color: color } = available.attributes;
    await this.selectVariation(size, color);
    // Confere o resultado, não só os cliques. O nome acessível dos botões muda enquanto o mouse está
    // sobre eles (o tooltip do plugin entra no nome), então a conferência é pela variação resolvida.
    await expect(this.variationId).toHaveValue(String(available.variation_id));
    return {
      size,
      color,
      priceCents: Math.round(available.display_price * 100),
      stock: available.max_qty === '' ? Number.POSITIVE_INFINITY : available.max_qty,
      cartName: `${name} - ${size}, ${color}`,
    };
  }

  /**
   * O plugin de variações marca o formulário com `wvs-loaded` quando liga os botões de tamanho e cor.
   * Antes disso o clique não faz nada. No CI, com os scripts chegando mais devagar, o tamanho ficava
   * sem seleção e "Comprar" continuava desabilitado.
   */
  async selectVariation(size: string, color: string) {
    await expect(this.form).toHaveClass(/\bwvs-loaded\b/);
    await this.sizeGroup.getByRole('radio', { name: size, exact: true }).click();
    await this.colorGroup.getByRole('radio', { name: color, exact: true }).click();
  }

  /** Estoque atual de uma variação, lido do mesmo JSON que o WooCommerce usa na tela. */
  async variationStock(size: string, color: string): Promise<number> {
    const variation = (await this.variations()).find(
      (v) => v.attributes.attribute_size === size && v.attributes.attribute_color === color,
    );
    if (!variation) throw new Error(`Variação ${size}/${color} não encontrada`);
    return variation.max_qty === '' ? Number.POSITIVE_INFINITY : variation.max_qty;
  }

  /**
   * Após escolher a variação, o botão mantém a classe "disabled" por alguns instantes.
   * Clicar nesse intervalo abre um alert e não adiciona nada — por isso a espera explícita.
   */
  async addToCart() {
    const name = await this.productName();
    await expect(this.addToCartButton).not.toHaveClass(/disabled/);
    await this.addToCartButton.click();
    await expect(this.successMessage).toContainText(messages.product.addedToCart(name));
  }

  /** O tema esconde o "Produto adicionado!" do plugin: o sinal visível é o link virar "Browse wishlist". */
  async addToWishlist() {
    await this.addToWishlistLink.click();
    await expect(this.browseWishlistLink).toBeVisible();
  }

  /** Dá um duplo clique em "Comprar" para verificar que apenas um item é adicionado. */
  async addToCartDoubleClick() {
    const name = await this.productName();
    await expect(this.addToCartButton).not.toHaveClass(/disabled/);
    await this.addToCartButton.dblclick();
    await expect(this.successMessage).toContainText(messages.product.addedToCart(name));
  }

  /**
   * Clica em "Comprar" esperando o alert nativo do navegador e devolve o texto dele.
   * O handler precisa existir ANTES do clique: o clique só termina depois que o alert é fechado.
   */
  async addToCartExpectingDialog(): Promise<string> {
    let message = '';
    this.page.once('dialog', async (dialog) => {
      message = dialog.message();
      await dialog.dismiss();
    });
    await this.addToCartButton.click();
    await expect.poll(() => message, { message: 'nenhum alert foi exibido' }).not.toBe('');
    return message;
  }
}
