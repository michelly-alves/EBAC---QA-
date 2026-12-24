// Textos exibidos pela aplicação, capturados da página real (loja em pt-BR).
// Centralizados aqui para que mudança de copy seja ajuste em um único lugar.
// Os valores seguem em português porque vêm do site; apenas as chaves são em inglês.
export const messages = {
  login: {
    unknownEmail: 'Endereço de e-mail desconhecido.',
    wrongPassword: (email: string) => `a senha fornecida para o e-mail ${email} está incorreta.`,
  },
  passwordReset: {
    sent: 'O e-mail de redefinição de senha foi enviado.',
    invalidLogin: 'Nome de usuário ou e-mail inválido.',
  },
  register: {
    // Mensagem vem em inglês no ambiente (BUG-02a).
    emailAlreadyRegistered: 'An account is already registered with',
    invalidEmail: 'Informe um endereço de e-mail válido.',
  },
  product: {
    // Com mais de uma unidade, o texto muda: "2 × “Produto” foram adicionados no seu carrinho."
    addedToCart: (product: string, quantity = 1) =>
      quantity === 1
        ? `“${product}” foi adicionado no seu carrinho.`
        : `${quantity} × “${product}” foram adicionados no seu carrinho.`,
    selectVariation: 'Selecione uma das opções do produto antes de adicioná-lo ao carrinho.',
    variationUnavailable: 'Desculpe, este produto não está disponível. Escolha uma combinação diferente.',
    outOfStock: 'Fora de estoque',
    inStock: (quantity: number) => `${quantity} em estoque`,
  },
  cart: {
    updated: 'Carrinho atualizado.',
    removed: (product: string) => `“${product}” removido.`,
    empty: 'Seu carrinho está vazio.',
    insufficientStock: 'não temos a quantidade suficiente',
    // Mensagem vem em inglês no ambiente (BUG-02b).
    nonexistentCoupon: (code: string) => `Coupon "${code.toLowerCase()}" cannot be applied because it does not exist.`,
    couponRequired: 'Informe o código do cupom.',
    // Também em inglês: o mini carrinho vazio, do mesmo tema (ver BUG-02).
    miniCartEmpty: 'You have no items in your shopping cart',
  },
  checkout: {
    required: (field: string) => `O campo "${field}" do endereço de faturamento é um campo obrigatório.`,
    invalidPostcode: 'O campo "CEP" do endereço de faturamento não é um CEP válido.',
    invalidPhone: 'O campo "Telefone" do endereço de faturamento não é um número de telefone válido.',
    invalidEmail: 'O campo "Endereço de e-mail" do endereço de faturamento não é um endereço de e-mail válido.',
    acceptTerms: 'Leia e aceite os termos e condições para prosseguir com o seu pedido.',
    cartProblems: 'Existem alguns problemas com os itens em seu carrinho.',
    // O começo da instrução de cada forma de pagamento: basta para saber que a caixa aberta é a da forma escolhida.
    paymentInstructions: {
      'Transferência bancária': 'Faça seu pagamento diretamente em nossa conta bancária.',
      Cheque: 'Envie seu cheque para',
      'Pagamento na entrega': 'Pagar em dinheiro na entrega.',
    },
    // Textos de modelo que a loja ainda exibe (BUG-13): o endereço de exemplo do WooCommerce na
    // instrução do cheque e o texto de preenchimento da página de termos.
    chequeTemplateAddress: 'Nome da loja, Rua da loja',
    termsPlaceholder: 'Lorem ipsum',
  },
  account: {
    confirmEmailToSeeOrders: 'Confirm your email address to check for past orders and link them to your account.',
    detailsSaved: 'Detalhes da conta modificados com sucesso.',
    addressSaved: 'Endereço alterado com sucesso.',
  },
  wishlist: {
    // "removida" é o texto do site, com o erro de concordância.
    removed: 'Produto removida com sucesso.',
  },
  search: {
    // O tema mostra o título em maiúsculas por CSS; o texto da página tem a caixa original.
    resultsHeading: (term: string) => new RegExp(`Resultados da pesquisa por: “${term}”`, 'i'),
  },
  order: {
    received: 'Obrigado. Seu pedido foi recebido.',
    waitingStatus: 'Aguardando',
    summary: (id: string, status: string) =>
      new RegExp(`O pedido #${id} foi realizado em .+ e atualmente está ${status}\\.`),
  },
} as const;
