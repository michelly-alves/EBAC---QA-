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
  sku: string;
  /** HTML da descrição, como o WooCommerce o insere na página ao escolher a variação. */
  variation_description: string;
};

export type SelectedVariation = {
  size: string;
  color: string;
  priceCents: number;
  stock: number;
  sku: string;
  /** Texto da descrição da variação, sem o HTML. */
  description: string;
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
  readonly quantityInput: Locator;
  readonly quantityPlusButton: Locator;
  readonly quantityMinusButton: Locator;
  readonly resetVariationsLink: Locator;
  /** Botões de tamanho e cor marcados, dos dois grupos. */
  readonly checkedOptions: Locator;
  readonly variationId: Locator;
  readonly variationDescription: Locator;
  readonly availability: Locator;
  readonly sku: Locator;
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
    this.quantityInput = this.form.getByRole('spinbutton', { name: 'Qty' });
    this.quantityPlusButton = this.form.getByRole('button', { name: '+', exact: true });
    this.quantityMinusButton = this.form.getByRole('button', { name: '-', exact: true });
    // Pela classe do WooCommerce: o nome acessível vem do aria-label, em inglês ("Clear options"),
    // e o texto visível é "Limpar". A classe não muda com a tradução.
    this.resetVariationsLink = this.form.locator('a.reset_variations');
    this.checkedOptions = this.form.getByRole('radio', { checked: true });
    // Campo oculto: o WooCommerce grava nele o id da variação quando tamanho e cor formam uma combinação válida.
    this.variationId = this.form.locator('input[name="variation_id"]');
    // Descrição e estoque só existem na página depois que tamanho e cor formam uma variação.
    this.variationDescription = this.form.locator('.woocommerce-variation-description');
    this.availability = page.locator('.woocommerce-variation-availability');
    this.sku = page.locator('.product_meta .sku');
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
      sku: available.sku,
      description: await this.page.evaluate((html) => {
        const el = document.createElement('div');
        el.innerHTML = html;
        return el.textContent ?? '';
      }, available.variation_description),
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
    const expected = await this.expectedAddedMessage();
    await expect(this.addToCartButton).not.toHaveClass(/disabled/);
    await this.addToCartButton.click();
    await expect(this.successMessage).toContainText(expected);
  }

  /** A mensagem de adicionado muda com a quantidade escolhida no campo. */
  private async expectedAddedMessage(): Promise<string> {
    return messages.product.addedToCart(await this.productName(), Number(await this.quantityInput.inputValue()));
  }

  /** O tema esconde o "Produto adicionado!" do plugin: o sinal visível é o link virar "Browse wishlist". */
  async addToWishlist() {
    await this.addToWishlistLink.click();
    await expect(this.browseWishlistLink).toBeVisible();
  }

  /** Dá um duplo clique em "Comprar" para verificar que apenas um item é adicionado. */
  async addToCartDoubleClick() {
    const expected = await this.expectedAddedMessage();
    await expect(this.addToCartButton).not.toHaveClass(/disabled/);
    await this.addToCartButton.dblclick();
    await expect(this.successMessage).toContainText(expected);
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
