import { test as base, type BrowserContext, type Page } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { ProductPage } from '../pages/ProductPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { OrderReceivedPage } from '../pages/OrderReceivedPage';
import { LoginPage } from '../pages/LoginPage';
import { LostPasswordPage } from '../pages/LostPasswordPage';
import { RegisterPage } from '../pages/RegisterPage';
import { MyAccountPage } from '../pages/MyAccountPage';
import { AccountDetailsPage } from '../pages/AccountDetailsPage';
import { AddressesPage } from '../pages/AddressesPage';
import { WishlistPage } from '../pages/WishlistPage';
import { ProductListPage } from '../pages/ProductListPage';
import { Header } from '../components/Header';
import { strongPassword, uniqueEmail } from '../data/customers';

type Pages = {
  homePage: HomePage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  orderReceivedPage: OrderReceivedPage;
  loginPage: LoginPage;
  lostPasswordPage: LostPasswordPage;
  registerPage: RegisterPage;
  myAccountPage: MyAccountPage;
  accountDetailsPage: AccountDetailsPage;
  addressesPage: AddressesPage;
  wishlistPage: WishlistPage;
  productListPage: ProductListPage;
  header: Header;
};

type Fixtures = Pages & {
  /**
   * Cliente recém-cadastrado e já logado no `page`.
   * Cada teste ganha a própria conta: o carrinho do WooCommerce é persistido por usuário,
   * então compartilhar uma conta entre testes paralelos misturaria carrinhos.
   */
  newCustomer: { email: string; password: string };
  /**
   * Página numa segunda sessão do navegador, sem login e com carrinho próprio: o visitante
   * que compra enquanto o `page` está logado em outra conta. Entra no networkMonitor como
   * a sessão principal e é fechada ao fim do teste, mesmo se ele falhar.
   */
  guestPage: Page;
  /**
   * Automático: registra respostas 5xx e requisições lentas do servidor e anexa ao relatório.
   * Serve para separar instabilidade do ambiente de falha real do teste ou do produto.
   * Observa a sessão do teste; `watch` inclui outra, com um rótulo nas linhas do anexo.
   */
  networkMonitor: { watch: (session: BrowserContext, label: string) => void };
};

export const test = base.extend<Fixtures>({
  homePage: async ({ page }, use) => use(new HomePage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
  orderReceivedPage: async ({ page }, use) => use(new OrderReceivedPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  lostPasswordPage: async ({ page }, use) => use(new LostPasswordPage(page)),
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  myAccountPage: async ({ page }, use) => use(new MyAccountPage(page)),
  accountDetailsPage: async ({ page }, use) => use(new AccountDetailsPage(page)),
  addressesPage: async ({ page }, use) => use(new AddressesPage(page)),
  wishlistPage: async ({ page }, use) => use(new WishlistPage(page)),
  productListPage: async ({ page }, use) => use(new ProductListPage(page)),
  header: async ({ page }, use) => use(new Header(page)),

  newCustomer: async ({ registerPage, myAccountPage }, use) => {
    const account = { email: uniqueEmail(), password: strongPassword() };
    await test.step(`pré-condição: cadastrar ${account.email}`, async () => {
      await registerPage.goto();
      await registerPage.register(account.email, account.password);
      await myAccountPage.expectLoggedIn();
    });
    await use(account);
  },

  guestPage: async ({ browser, networkMonitor }, use) => {
    const guest = await browser.newContext();
    networkMonitor.watch(guest, 'visitante');
    await use(await guest.newPage());
    await guest.close();
  },

  networkMonitor: [
    async ({ context }, use, testInfo) => {
      const SLOW_MS = 10_000;
      const relevantTypes = new Set(['document', 'xhr', 'fetch']);
      const serverErrors: string[] = [];
      const slowResponses: string[] = [];
      const startedAt = new Map<object, number>();

      // Escuta a sessão, não só uma página: pega também abas e janelas abertas por ela.
      const watch = (session: BrowserContext, label?: string) => {
        const prefix = label ? `[${label}] ` : '';
        session.on('request', (req) => startedAt.set(req, Date.now()));
        session.on('response', (res) => {
          const req = res.request();
          if (!relevantTypes.has(req.resourceType())) return;
          const ms = Date.now() - (startedAt.get(req) ?? Date.now());
          const line = `${prefix}${res.status()} ${req.method()} ${res.url()} (${(ms / 1000).toFixed(1)}s)`;
          if (res.status() >= 500) serverErrors.push(line);
          else if (ms >= SLOW_MS) slowResponses.push(line);
        });
      };
      watch(context);

      await use({ watch });

      if (serverErrors.length) {
        testInfo.annotations.push({ type: 'ambiente', description: `${serverErrors.length} resposta(s) 5xx` });
        await testInfo.attach('respostas-5xx.txt', { body: serverErrors.join('\n'), contentType: 'text/plain' });
      }
      if (slowResponses.length) {
        testInfo.annotations.push({
          type: 'ambiente',
          description: `${slowResponses.length} resposta(s) acima de ${SLOW_MS / 1000}s`,
        });
        await testInfo.attach('respostas-lentas.txt', { body: slowResponses.join('\n'), contentType: 'text/plain' });
      }
    },
    { auto: true },
  ],
});

// expect com as asserções próprias da suíte (toHaveCents).
export { expect } from './matchers';
