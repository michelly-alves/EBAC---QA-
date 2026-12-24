// Produto da vitrine da home usado no fluxo principal.
// A variação (tamanho/cor) NÃO é fixa: é escolhida em tempo de execução entre as que têm estoque,
// porque o ambiente é compartilhado e o estoque muda a cada compra.
export const showcaseProduct = {
  name: 'Ingrid Running Jacket',
  slug: 'ingrid-running-jacket',
};

// Segundo produto, para o carrinho com mais de um item. No mapeamento custava R$56,25:
// com centavos, a soma das linhas também confere o arredondamento.
export const secondProduct = {
  name: 'Josie Yoga Jacket',
  slug: 'josie-yoga-jacket',
};

// Produto com ao menos uma variação esgotada no mapeamento (Augusta XS/Blue).
export const soldOutVariationProduct = {
  name: 'Augusta Pullover Jacket',
  slug: 'augusta-pullover-jacket',
};
