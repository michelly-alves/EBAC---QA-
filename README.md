# EBAC Shop: automação E2E da jornada de compra

[![CI](https://github.com/michelly-alves/EBAC---QA-/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/michelly-alves/EBAC---QA-/actions/workflows/ci.yml)

Automação e análise de qualidade do fluxo de compra da [EBAC Shop](https://lojaebac.ebaconline.art.br/): vitrine → produto → carrinho → checkout → pedido → "Meus pedidos".

**Resumo**

- **Fluxo obrigatório automatizado até o pedido criado.** O ambiente aceita pagamento offline, então a compra é finalizada de verdade.
- **60 cenários em 13 specs:** a jornada em profundidade (carrinho, checkout, pagamentos, integridade, "Meus pedidos") e o caminho feliz das demais funcionalidades (lista de desejos, busca, menu, "Minha conta", login, cadastro e senha perdida).
- **13 bugs**, cada um com um teste que fica vermelho enquanto o bug existir e anexa a evidência.
- **Parecer:** a loja pode vender, com uma ressalva de configuração: na transferência e no cheque, o cliente não recebe os dados para pagar (BUG-13). O maior risco é o servidor, não a tela.
- **Investigação:** a hipótese principal foi reproduzida. Um pedido de visitante feito com o e-mail de uma conta não aparece em "Meus pedidos".
- **Relatório da última execução completa** no [GitHub Pages](https://michelly-alves.github.io/EBAC---QA-/), com screenshot, vídeo e *trace* de cada bug.

## Stack

| | Escolha | Por quê |
|---|---|---|
| Framework | Playwright Test 1.66 | Auto-waiting, asserções *web-first*, *trace*, vídeo e relatório HTML nativos |
| Linguagem | TypeScript (strict) | Erro de locator ou de método aparece no typecheck, não na execução |
| Navegador | Chrome local; Chromium no CI | O canal `chrome` não existe no runner |
| Padrões | Page Object, fixtures e *flows* | Locators num só lugar; specs legíveis como cenário de negócio |
| Qualidade de código | ESLint, Prettier e `tsc` | Validados no CI |

## Como executar

**Pré-requisitos:** Node.js 20+ e Google Chrome.

```bash
npm install
npx playwright install ffmpeg   # gravador de vídeo; sem ele, os testes falham ao abrir o navegador
npm test
```

Não é preciso configurar nada: sem `.env`, o *global setup* cadastra uma conta para os testes de login. Para usar uma conta fixa, copie `.env.example` para `.env` e preencha `LOJA_USER` e `LOJA_PASSWORD`.

| Comando | O que faz |
|---|---|
| `npm test` | Suíte completa (2 workers, 1 retry) |
| `npm run test:smoke` | Caminho crítico (`@smoke`): compra, login e cadastro |
| `npm run test:bugs` | Só os bugs conhecidos (`@bug`) |
| `npx playwright test --project chrome` | Suíte sem os testes de bug |
| `npm run test:headed` / `test:ui` | Com navegador visível / modo interativo |
| `npm run report` | Relatório HTML da última execução |
| `npm run lint` / `format` / `typecheck` | Qualidade de código |

Vídeo e *trace* ficam só nas falhas; `VIDEO=on npm test` grava vídeo de todos os testes.

## Estrutura do projeto

```
├── .github/workflows/ci.yml    # lint, formato, typecheck e smoke; suíte completa sob demanda
├── playwright.config.ts        # timeouts, retries, workers, reporters, vídeo/trace
├── src/
│   ├── pages/                  # Page Objects (um por tela)
│   ├── components/Header.ts    # menu, busca, mini carrinho e lista de desejos (comum a todas as páginas)
│   ├── flows/purchase.ts       # passos reutilizados como pré-condição
│   ├── fixtures/               # Page Objects, cliente novo, monitor de rede; matcher toHaveCents
│   ├── data/                   # mensagens da aplicação, produtos, geração de clientes
│   ├── utils/                  # centavos, espera de layout, evidências, caixa de e-mail temporária, links
│   └── setup/global-setup.ts   # garante a conta dos testes de login
└── tests/                      # cada bug fica no spec da área que afeta, com a tag @bug
    ├── auth/                   # login, cadastro e senha perdida
    ├── account/                # Minha conta: dados, senha e endereços
    ├── navigation/             # menu e busca
    └── purchase/               # produto, carrinho, checkout, pagamentos, jornada, integridade, meus pedidos, lista de desejos
```

## Cenários automatizados

### Fluxo obrigatório: [purchase-flow.spec.ts](tests/purchase/purchase-flow.spec.ts) `@smoke`

Um teste com os 7 passos do enunciado como `test.step`. O relatório mostra em qual passo falhou.

| Passo | Asserções |
|---|---|
| 1. Acessar a home | Vitrine com o produto escolhido |
| 2. Escolher um produto | URL e título do produto |
| 3. Adicionar ao carrinho | Variação **com estoque** escolhida na execução; mensagem de sucesso; mini carrinho com o preço e 1 item |
| 4. Acessar o carrinho | Variação certa, quantidade 1, preço unitário e total |
| 5. Alterar a quantidade (1 → 2) | Subtotal da linha **e** total = preço × 2 |
| 6. Seguir para o checkout | Revisão com "× 2" e o total certo |
| 7. Finalizar (transferência) | "Pedido recebido" com número, método, total, item × 2, endereço e CEP; carrinho esvaziado depois |

Os valores são comparados em **centavos**, a partir do preço que o WooCommerce publica para a variação: sem preço fixo no teste e sem erro de arredondamento. A asserção `toHaveCents` ([matchers.ts](src/fixtures/matchers.ts)) relê o elemento até o valor bater, como as nativas do Playwright, e mostra a diferença em reais.

### Demais cenários

| Spec | O que cobre |
|---|---|
| `purchase/product` | Variação obrigatória e variação esgotada bloqueadas; descrição, estoque e SKU da variação; "Limpar"; 2 unidades pelo "+"; quantidade limitada ao estoque |
| `purchase/cart` | "+" e "−" recalculam; dois produtos (subtotal, total, mini carrinho, remover um); "Desfazer"; quantidade acima do estoque e negativa; cupom inexistente e vazio; carrinho vazio |
| `purchase/checkout` | Campos obrigatórios (8 mensagens, em ordem); CEP, telefone e e-mails inválidos; bloqueio acima do estoque; termos e política de privacidade |
| `purchase/payments` | Pedido com cheque e com pagamento na entrega; forma marcada por padrão e a instrução de cada forma |
| `purchase/integrity` | Baixa no estoque; duplo clique em "Comprar" e em "Finalizar compra" não duplica |
| `purchase/my-orders` | Pedido do cliente logado em "Meus pedidos"; pedido de visitante com o e-mail de uma conta não aparece nela |
| `purchase/wishlist` | Salvar, remover e comprar a partir da lista, com o preço da lista cobrado no pedido |
| `navigation/navigation` | Menu "Comprar" e busca até a página do produto |
| `account/my-account` | Nome, senha e endereços; o endereço salvo preenche o checkout |
| `auth/*` | Login válido e inválido; cadastro novo, duplicado e com e-mail inválido; senha perdida |

## Decisões técnicas

- **Locators validados na página real, não adivinhados.** `getByRole` e `getByLabel` primeiro; CSS só onde não há nome acessível. Os casos que pediram cuidado estão comentados no código.
- **Espera por sinal real, sem `waitForTimeout`.** Cinco comportamentos assíncronos do tema e do WooCommerce têm espera própria:

| Comportamento | Tratamento |
|---|---|
| "Comprar" fica desabilitado por instantes depois de escolher a variação | Esperar a classe `disabled` sair antes do clique |
| A atualização do carrinho é AJAX e troca o HTML do formulário | Marcar o formulário atual e esperar o POST **e** um formulário novo; senão o teste lê o total antigo |
| O medidor de senha empurra o botão "Register" (BUG-01) | Sair do campo e esperar a posição estabilizar |
| Tamanho e cor só respondem depois que o plugin de variações inicia (visto no CI) | Esperar a classe `wvs-loaded` e conferir o `variation_id` resolvido |
| O erro do cupom só ganha `role="alert"` com a atualização seguinte do carrinho, que às vezes dá 502 | Localizar a mensagem pelo id, que existe desde a primeira resposta |

- **Isolamento.** Cada teste tem contexto e carrinho próprios. Os testes logados usam uma conta nova (fixture `newCustomer`), porque o WooCommerce guarda o carrinho por usuário. Reaproveitar uma sessão (`storageState`) não compensa: só 9 testes cadastram conta (~1,5 min no total), e todos precisam de uma conta sem histórico.
- **Dados que não envelhecem.** Nenhuma variação é fixa: o teste escolhe uma com estoque suficiente no momento. E-mails são únicos, no domínio reservado `example.com`; a exceção é o BUG-11, que precisa de uma caixa que receba mensagens (Maildrop).
- **Instabilidade separada de falha real.** A fixture `networkMonitor` anexa a cada teste as respostas 5xx e as lentas e marca o teste com a anotação `ambiente`. Com 1 retry, um 502 vira *flaky* com a causa anexada.
- **Bugs como código, vermelhos até a correção.** Cada bug tem um teste `@bug` que confere o comportamento **esperado**, no spec da área afetada. A asserção é um `expect.soft` com o ID na mensagem ("BUG-07: …"). Os testes `@bug` rodam no projeto `bugs` com 1 repetição, porque um 502 numa etapa anterior impedia a reprodução. Corrigido o bug, basta tirar a tag. Para conviver com um bug sem travar a pipeline, o caminho é inverter só a asserção do bug, não usar `test.fail()`, que aceita qualquer falha.
- **Pré-condições pela interface, não por API.** Montar o carrinho por requisição economizaria segundos, mas exigiria manter um segundo caminho. É o primeiro ponto de otimização se a suíte crescer.
- **Configuração.** Timeouts generosos (o servidor chega a 30 s+), 2 workers (com 3, os 502 ficam frequentes), 1 retry local e 2 no CI.

## Análise de qualidade

### Cenários mais críticos

Ordenados pelo custo da falha para o negócio; o esforço da suíte segue a mesma ordem.

| # | Cenário | Por que é crítico | Coberto em |
|---|---|---|---|
| 1 | Compra ponta a ponta | É a receita da loja. Na transferência e no cheque, o pedido sai sem os dados para pagar (BUG-13a) | `purchase-flow`, `payments` |
| 2 | Integridade de valores e de transação | Preço × quantidade tem de bater do carrinho ao pedido, sem cobrança ou baixa de estoque duplicada | `purchase-flow`, `cart`, `integrity` |
| 3 | O pedido aparece para o cliente | Sintoma do desafio de investigação; pedido "sumido" gera suporte e pagamento duplicado | `my-orders` |
| 4 | Proteção de estoque | O carrinho aceita quantidade acima do estoque (BUG-04); o checkout segura | `checkout`, `cart`, `product`, `integrity` |
| 5 | Validações do checkout | Pedido com dados inválidos não pode ser faturado nem entregue | `checkout` |
| 6 | Login, cadastro e senha perdida | Porta de entrada de "Meus pedidos" (BUG-01, BUG-11) | `login`, `register`, `password-reset` |
| 7 | Outras entradas da compra e dados da conta | Lista de desejos, busca e endereço salvo (BUG-08 a BUG-10) | `wishlist`, `navigation`, `my-account` |

### Riscos identificados

| Risco | Como a suíte lida |
|---|---|
| Pedido de visitante não vinculado à conta com o mesmo e-mail | Teste de caracterização em `my-orders` |
| Servidor instável: 502 em POST e respostas de 0,4 s a 30 s+ | `networkMonitor`, retry, 2 workers e timeouts generosos |
| Estoque compartilhado, que cai com o uso | Variação escolhida pelo estoque atual |
| Carrinho persistido por usuário | Conta nova por teste logado |
| O teste de e-mail depende de um serviço público (Maildrop) | Erro próprio ("Maildrop indisponível"), que não se confunde com o BUG-11 |
| Cada execução cria pedidos e contas reais | E-mails em `example.com` e volume mínimo por execução |

### O que testei

A jornada do enunciado em profundidade, com valores conferidos em todas as etapas, e o que a protege: estoque, integridade, validações, formas de pagamento, "Meus pedidos" e autenticação. Os testes negativos ficaram onde o erro custa dinheiro ou gera suporte. Das demais funcionalidades, o caminho feliz, com profundidade onde elas encostam na compra.

### O que **não** testei, e por quê

| Fora do escopo | Por quê |
|---|---|
| Avaliar produto | A avaliação fica pública num catálogo compartilhado, sem acesso ao admin para apagar |
| Comparar, quick view, filtros, blog, barra flutuante, busca no modal | Não levam à compra ou repetem telas já cobertas. A busca escapa XSS (verificado manualmente) |
| Páginas de demonstração do tema | Registradas no BUG-08 |
| Segurança ofensiva e carga | Afetariam outras pessoas num ambiente compartilhado; recomendo ambiente isolado |
| Gateway real, frete, país e estado | O ambiente só tem pagamento offline e não tem frete nem imposto |
| E-mails e redefinição de senha até o fim | A loja não entrega e-mail (BUG-11); o teste do BUG-11 já é o caminho quando o envio funcionar |
| Cupom válido | Não há cupom válido conhecido no ambiente |
| Painel administrativo | Sem acesso |
| Outros navegadores e mobile | Trade-off de tempo; a config aceita novos `projects` sem mudar os testes |
| 3 unidades, lista com 5 produtos | Mesmo mecanismo de casos já cobertos |
| Outras validações do login; trocar o e-mail da conta | Mensagens padrão do WooCommerce; o e-mail novo precisaria de confirmação, e a loja não entrega e-mail (BUG-11) |
| Regressão visual e auditoria de acessibilidade | Baixo retorno neste escopo; os locators por role já expuseram três problemas (ver Observações) |

## Bugs encontrados

Cada bug tem um teste `@bug` que anexa a evidência (screenshot e medição) e confere o comportamento esperado. `npm run test:bugs` roda todos. Ambiente: https://lojaebac.ebaconline.art.br, Google Chrome, desktop 1280×720.

| ID | Título | Severidade | Teste |
|---|---|---|---|
| BUG-01 | Primeiro clique em "Register" é ignorado quando a senha é colada ou autopreenchida | Média | `auth/register` |
| BUG-02 | Mensagens de erro em inglês (02a no cadastro, 02b no cupom) | Baixa | `auth/register`, `purchase/cart` |
| BUG-03 | CEP vazio diz "não é um CEP válido" em vez de "campo obrigatório" | Baixa | `purchase/checkout` |
| BUG-04 | Carrinho salva quantidade acima do estoque, com mensagens contraditórias | Média | `purchase/cart` |
| BUG-05 | Primeiro clique em "+" ou "−" não atualiza o carrinho | Baixa | `purchase/cart` |
| BUG-06 | Campos do checkout não limitam o tamanho do texto | Média | `purchase/checkout` |
| BUG-07 | Mini carrinho não acompanha as alterações feitas no carrinho | Baixa | `purchase/cart` |
| BUG-08 | Menu com itens sem destino e páginas de demonstração do tema | Baixa | `navigation/navigation` |
| BUG-09 | "Ver opções" da lista de desejos deixa de abrir o produto depois de uma remoção | Baixa | `purchase/wishlist` |
| BUG-10 | Produto comprado a partir da lista de desejos continua nela | Baixa | `purchase/wishlist` |
| BUG-11 | E-mail de redefinição de senha não chega, embora a loja confirme o envio | Alta | `auth/password-reset` |
| BUG-12 | Link da política de privacidade leva a uma página inexistente | Média | `purchase/checkout` |
| BUG-13 | Textos de modelo no checkout: pagamento sem os dados da loja (13a) e termos em "Lorem ipsum" (13b) | Alta | `purchase/payments`, `purchase/checkout` |

### Parecer de qualidade

**A loja pode vender.** A compra funciona de ponta a ponta, cobra o valor certo e o checkout bloqueia a venda sem estoque. Nenhum bug impede o pedido ou altera o valor cobrado. A ressalva é de configuração: na transferência, que já vem marcada, e no cheque, o cliente não recebe os dados para pagar (BUG-13a). Só o pagamento na entrega está completo.

**O maior risco é o servidor, não a tela.** Os 502 intermitentes acontecem em POST e são um dos caminhos para "pagou e o pedido não aparece". Antes dos bugs, eu levaria ao Backend a capacidade do servidor e a idempotência do checkout.

**Ordem de correção que eu proporia**, por frequência, impacto e custo:

| # | Bugs | Por quê |
|---|---|---|
| 1 | BUG-13 | Duas das três formas de pagamento sem os dados para pagar. A correção é só configuração |
| 2 | BUG-11 | Sem e-mail, não há redefinição de senha nem vínculo do pedido de visitante à conta |
| 3 | BUG-12 | Risco de conformidade com a LGPD; basta publicar a política |
| 4 | BUG-07 e BUG-05 | O total diverge em toda alteração de quantidade; as correções são pequenas |
| 5 | BUG-01 | O cadastro parece não funcionar para quem cola a senha; a correção é de CSS |
| 6 | BUG-04 e BUG-06 | O sistema guarda dados que deveria recusar |
| 7 | BUG-02, 03, 08, 09 e 10 | Lote de textos, menu e lista de desejos, sem efeito em valor ou pedido |

**Decisão de produto, não bug:** o pedido de visitante só entra em "Meus pedidos" depois que o cliente confirma o e-mail. É a regra do WooCommerce, e gera o sintoma da investigação.

### BUG-01: Primeiro clique em "Register" é ignorado

- **Atual:** com a senha colada ou autopreenchida, o primeiro clique em "Register" não faz nada; só o segundo cadastra.
- **Causa:** o medidor de força de senha aparece no *blur* do campo, ou seja, no `mousedown` do clique, e empurra o botão ~29 px para baixo. O `mouseup` cai fora do botão e o clique se perde. **Sugestão:** reservar a altura do medidor.

### BUG-02: Mensagens de erro em inglês

- **Atual:** "An account is already registered with…" no cadastro com e-mail existente e "Coupon "cupominexistente" cannot be applied because it does not exist." no cupom inexistente. Botões, formulários e avisos em inglês aparecem em várias outras telas.
- **Causa provável:** tradução incompleta do tema e dos plugins. São dois testes (02a e 02b) para que a correção de uma mensagem apareça sem depender da outra.

### BUG-03: CEP vazio com mensagem de formato

- **Atual:** com os campos vazios, o checkout diz que o CEP "não é um CEP válido", enquanto os demais campos dizem "é um campo obrigatório". O cliente procura um erro de formato num campo que nem preencheu.

### BUG-04: Carrinho aceita quantidade acima do estoque

- **Atual:** com estoque + 5 (o teste remove o `max` do campo, como se o estoque caísse entre adicionar e atualizar), a tela mostra ao mesmo tempo "não temos a quantidade suficiente" e "Carrinho atualizado.", e a quantidade inválida fica salva.
- **Severidade média, não alta:** o checkout bloqueia a finalização, e um teste regular garante isso.

### BUG-05: Atualização automática do carrinho é inconsistente

- **Atual:** o primeiro clique em "+" ou "−" muda a quantidade, mas não o subtotal nem o total, e nenhuma requisição é feita. Do segundo clique em diante, o carrinho atualiza sozinho.
- **Causa:** o tema "clica" em "Update Cart" antes de habilitar o botão, e no primeiro clique ele ainda está desabilitado. O `CartPage` trata essa corrida.

### BUG-06: Campos do checkout não limitam o tamanho do texto

- **Atual:** nenhum campo tem `maxlength`, e o servidor grava no pedido um nome de 200 caracteres, que quebra o layout do "Pedido recebido".
- **Impacto:** além do layout, valores sem limite estouram integrações como NF-e, transportadora e ERP.

### BUG-07: Mini carrinho não acompanha o carrinho

- **Atual:** depois de alterar a quantidade ou remover um item, a tabela mostra o total novo, e o mini carrinho do cabeçalho, na mesma página, continua com o antigo até a página ser recarregada.
- **Causa provável:** a página não carrega o `wc-cart-fragments`, que desde o WooCommerce 7.8 só é carregado quando algum componente pede, e o mini carrinho do tema não pede. A cobrança sai certa, porque o checkout lê o carrinho do servidor.

### BUG-08: Menu com itens sem destino e páginas de demonstração

- **Atual:** "Categorias" e "Mais vendidos" apontam para `#`. Os submenus de "Home" e "Blog" listam páginas de demonstração do tema, como a Home 3, com a seção "MOBILE - SMARTPHONE" preenchida com jaquetas.
- **Causa provável:** o menu veio do conteúdo de demonstração do tema e não foi revisado.

### BUG-09: "Ver opções" da lista de desejos deixa de abrir o produto depois de uma remoção

- **Atual:** depois de remover um produto da lista, o "Ver opções" dos demais tenta adicionar direto ao carrinho. O WooCommerce recusa, porque o produto tem tamanho e cor, e o cliente precisa de mais um clique, no link do aviso.
- **Causa provável:** a lista recarregada gera o link de produto simples para um produto com variações.

### BUG-10: Produto comprado a partir da lista de desejos continua nela

- **Atual:** o link "Ver opções" leva o parâmetro `remove_from_wishlist_after_add_to_cart`, mas o "Comprar" da página do produto não o repassa, e o produto continua na lista.

### BUG-11: E-mail de redefinição de senha não chega

- **Atual:** a loja confirma "O e-mail de redefinição de senha foi enviado.", mas nada chega. Testei com caixas de dois provedores (Guerrilla Mail e Maildrop): esperei 4 min e conferi de novo depois de uns 10 min. Nem o e-mail de boas-vindas da conta nova chegou.
- **Causa provável:** envio de e-mail não configurado ou descartado pelo servidor. A pergunta para o Backend é se há SMTP e o que mostra o log de envio.
- **Severidade alta:** quem esquece a senha perde o acesso à conta, e o e-mail que vincula pedidos de visitante à conta também não chega. O teste espera o e-mail numa caixa do Maildrop por 1 min.

### BUG-12: Link da política de privacidade leva a uma página inexistente

- **Atual:** no checkout e no cadastro, "política de privacidade" abre "Página não encontrada" (404, `/?page_id=3`).
- **Causa provável:** `?page_id=` é o endereço que o WordPress gera para página não publicada; a política criada na instalação ficou em rascunho.
- **Severidade média:** a loja diz que usa os dados pessoais conforme uma política que não existe, um risco de conformidade com a LGPD.

### BUG-13: Textos de modelo no checkout

- **Atual:** (a) o cheque manda o pagamento para "Nome da loja, Rua da loja, Cidade da loja…", e o "Pedido recebido" da transferência não mostra banco, agência nem conta; (b) os termos que o cliente aceita para comprar são "Lorem ipsum".
- **Causa provável:** a conta bancária, a instrução do cheque e a página de termos ficaram com o conteúdo de exemplo do WooCommerce e do tema.
- **Severidade alta:** em duas das três formas de pagamento, o cliente fecha o pedido sem ter para onde pagar, e o e-mail do pedido, que também levaria os dados, não chega (BUG-11).

### Observações (não classificadas como bug)

- **Instabilidade do servidor:** 502 (nginx) intermitentes, sempre em POST, em ~0,2–0,3 s. Não é timeout; sugere o pool do PHP saturado.
- **Enumeração de contas:** o login e a "Senha perdida" respondem diferente para e-mail com e sem conta, então qualquer pessoa descobre quem é cliente. É o padrão do WooCommerce; uma mensagem única fecha a brecha.
- **Acessibilidade:** "Remember me" sem `<label>`; na home, o botão que abre a busca é só um ícone, sem nome acessível; o link "Limpar" é anunciado em inglês ("Clear options").
- **Sem frete:** o checkout de produto físico não tem etapa de entrega.
- **Concordância:** "Produto removida com sucesso." na lista de desejos.

### Sugestões de melhoria

- **"Comprar" não leva à compra:** o botão só adiciona ao carrinho. Chamá-lo de "Adicionar ao carrinho" ou levar o cliente ao carrinho depois de adicionar, que é uma opção do WooCommerce.
- **Aviso de variação num popup do navegador:** é o padrão do WooCommerce, mas trava a página e não diz qual opção falta. Trocar por um aviso na página.
- **Português e inglês misturados:** completar a tradução; depois, se fizer sentido, oferecer um seletor de idioma ou usar o idioma do navegador.
- **"Mais vendidos":** a ordenação por popularidade já usa a quantidade vendida. Mostrar os vendidos no card, apontar o menu para essa ordenação e esconder a ordenação por avaliação enquanto não houver avaliações.

## Desafio de investigação

> **Cenário:** "Às vezes, o cliente paga, mas o pedido não aparece na tela de 'Meus Pedidos'."
> Sem acesso ao código-fonte; com acesso a produção, logs básicos e apoio de Produto e Backend.

### Primeira ação

**Pegar 2 ou 3 casos reais e reconstruir a linha do tempo de cada um**, cruzando três fontes pelo identificador do pagamento:

1. **Gateway:** a transação foi aprovada, e quando.
2. **Logs do nginx e da aplicação:** o checkout e o webhook chegaram, e com que status.
3. **Backend:** o pedido existe, com qual status e vinculado a qual cliente (`customer_id`).

"Pagou e não aparece" pode ser falha de criação, de vínculo ou de exibição, com donos e correções diferentes. Antes de levantar hipótese, é preciso saber em qual elo a corrente quebra.

### Hipótese inicial

**O pedido é criado, mas não fica vinculado à conta.** Reproduzi isso em [my-orders.spec.ts](tests/purchase/my-orders.spec.ts): um cliente com conta compra sem estar logado, com o mesmo e-mail. O pedido é criado como pedido de visitante, e "Meus pedidos" mostra "Nenhum pedido" com o aviso "Confirm your email address to check for past orders…".

O WooCommerce só vincula o pedido de visitante depois que o cliente confirma o e-mail, e aqui o e-mail nem chega (BUG-11). Isso explica o "às vezes" (só afeta quem comprou deslogado) e por que o suporte acha o pedido e o cliente não.

Se os casos reais não forem de visitante, as próximas hipóteses são:

- **Webhook do gateway** falhando ou atrasando: o pedido fica "Pendente" com o pagamento aprovado.
- **502 no checkout:** o cliente vê erro enquanto o backend processou, ou tenta de novo e a segunda tentativa cobra sem criar pedido. Pergunta para o Backend: o checkout é **idempotente**?

### Como reduzir a incerteza rapidamente

| Pergunta | Como respondo | Se "sim", aponta para |
|---|---|---|
| O pedido existe no backend? | Busca por ID da transação, e-mail e horário | Vínculo ou exibição, não criação |
| Está vinculado ao cliente? | `customer_id` (0 = visitante) | Compra deslogada, e-mail não confirmado |
| Qual o status? | Admin ou Backend | "Pendente" com pagamento aprovado: webhook |
| Houve 5xx ou timeout no checkout ou no webhook? | Logs do nginx e da aplicação no horário | Instabilidade e falta de idempotência |
| Qual o recorte? | Com Produto: logado × visitante, forma de pagamento, dispositivo, horário | Tamanho e prioridade |

### Depois de achar a causa

- **Teste no nível certo:** se a causa for o webhook ou a idempotência, o teste é de API: simular o callback do gateway, e o mesmo callback duas vezes, e conferir o pedido indo para "Processando" uma vez só.
- **Detectar em produção antes do cliente:** conciliar periodicamente os pagamentos aprovados no gateway com os pedidos pagos no backend, com um alerta quando a diferença passar de zero.
- **Levar a regra a Produto:** se a causa for o vínculo, avisar no "Pedido recebido" que o pedido entra na conta depois da confirmação, ou oferecer o login no checkout quando o e-mail já tem conta. Vincular sem confirmação não resolve: o pedido de quem errou o e-mail iria para a conta de outra pessoa.

## Qualidade de código e CI

- **ESLint** com `eslint-plugin-playwright` e duas regras com tipos do `typescript-eslint` (`no-floating-promises` e `await-thenable`), com `--max-warnings 0`. O `await` esquecido numa ação de Page Object faz o teste seguir antes de a ação terminar, e só a regra com tipos pega esse caso.
- **Prettier** e **tsc** em modo strict.
- **GitHub Actions** ([ci.yml](.github/workflows/ci.yml)): a cada push e PR, lint, formato, typecheck e o smoke da compra. A suíte completa roda sob demanda, porque cria pedidos reais, e o relatório dela vai para o GitHub Pages. Só uma execução E2E por vez contra a loja (`concurrency`).
- **O CI achou o que a máquina local escondia:** 3 testes passavam no Windows e falhavam no Linux. Dois conferiam o texto da validação nativa, que muda com o idioma; o outro clicava no tamanho antes de o plugin de variações iniciar. Foram corrigidos.

## Evidências

| Onde | O quê |
|---|---|
| [Relatório da suíte completa](https://michelly-alves.github.io/EBAC---QA-/) | Última execução completa no CI, com screenshot, vídeo e *trace* dos bugs, sem precisar rodar nada |
| [Execuções do CI](https://github.com/michelly-alves/EBAC---QA-/actions/workflows/ci.yml) | Histórico do smoke e da suíte completa |
| `npm run report` | Relatório HTML local, com passos, screenshots, vídeos e *traces* |
| Anexos de cada teste | Medições dos bugs e respostas 5xx ou lentas de cada tentativa |
| `test-results/results.json` e `junit.xml` | Saída estruturada para CI |

### Como ler o relatório

| No relatório | Significa |
|---|---|
| Verde | Comportamento correto verificado |
| Vermelho com `@bug` | O bug continua presente. O erro começa com o ID ("BUG-07: …"), e os anexos trazem a evidência. Se o erro não começa com o ID e há a anotação `ambiente`, aquela tentativa caiu pelo servidor |
| Verde com `@bug` | O bug foi corrigido: basta tirar a tag |
| *Flaky* com `@bug` | Uma tentativa mostrou o comportamento esperado. Se a outra caiu por 502, o bug foi corrigido; se caiu na asserção do bug, ele é intermitente |
| *Flaky* | Falhou e passou na repetição. A anotação `ambiente` mostra se a causa foi o servidor |
| Vermelho sem `@bug` | Regressão real |
