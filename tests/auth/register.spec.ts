import { test, expect } from '../../src/fixtures/test';
import { storeAccount, strongPassword, uniqueEmail } from '../../src/data/customers';
import { messages } from '../../src/data/messages';
import { attachScreenshot, attachText } from '../../src/utils/evidence';

test.describe('Cadastro - Minha conta', () => {
  test.beforeEach(async ({ registerPage }) => {
    await registerPage.goto();
  });

  test(
    'cadastra com e-mail novo e entra logado no painel',
    { tag: '@smoke' },
    async ({ registerPage, myAccountPage }) => {
      const email = uniqueEmail();

      await registerPage.register(email, strongPassword());

      // O WooCommerce usa a parte local do e-mail como nome de usuário.
      await myAccountPage.expectLoggedIn(email.split('@')[0]);
    },
  );

  test(
    'BUG-01: o primeiro clique em "Register" deveria cadastrar, mesmo com a senha colada/autopreenchida',
    { tag: '@bug' },
    async ({ registerPage, myAccountPage }, testInfo) => {
      // Posição no documento (não na viewport), para medir quanto o medidor de senha empurra o botão.
      const buttonPosition = () =>
        registerPage.registerButton.evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));

      await registerPage.fillCredentials(uniqueEmail(), strongPassword());
      const before = await buttonPosition();
      await attachScreenshot(testInfo, registerPage.form, 'bug01-antes-do-clique');

      await registerPage.registerButton.click();
      const after = await buttonPosition();
      await attachScreenshot(testInfo, registerPage.form, 'bug01-depois-do-clique');
      await attachText(testInfo, 'bug01-medicao', [
        `Posição do botão Register antes do clique: y=${before}px`,
        `Posição do botão Register depois do clique: y=${after}px`,
        `Deslocamento causado pelo medidor de força de senha: ${after - before}px`,
        `Medidor exibido: "${await registerPage.strengthMeter.innerText()}"`,
      ]);

      await expect
        .soft(myAccountPage.navigation, 'BUG-01: o primeiro clique deveria cadastrar e abrir o painel da conta')
        .toBeVisible({ timeout: 15_000 });
    },
  );

  test('conta cadastrada consegue fazer login depois', async ({ page, registerPage, loginPage, myAccountPage }) => {
    const email = uniqueEmail();
    const password = strongPassword();
    await registerPage.register(email, password);
    await myAccountPage.expectLoggedIn();

    await myAccountPage.logoutLink.click();
    await expect(loginPage.form).toBeVisible();
    await loginPage.login(email, password);

    await myAccountPage.expectLoggedIn(email.split('@')[0]);
    await expect(page).toHaveURL(/\/minha-conta\/$/);
  });

  test('não permite cadastrar e-mail já existente', async ({ registerPage }) => {
    await registerPage.register(storeAccount.username, strongPassword());

    await expect(registerPage.errorNotice).toContainText(messages.register.emailAlreadyRegistered);
    await expect(registerPage.errorNotice).toContainText(storeAccount.username);
  });

  // Mesmo fluxo do teste acima, mas asserção sobre o IDIOMA da mensagem (i18n incompleto do tema).
  // Rastreado à parte do cupom (BUG-02b) para que a correção de uma apareça sem a outra.
  test(
    'BUG-02a: mensagem de e-mail já cadastrado deveria estar em português',
    { tag: '@bug' },
    async ({ registerPage }, testInfo) => {
      await registerPage.register(storeAccount.username, strongPassword());
      await expect(registerPage.errorNotice).toBeVisible();
      const shown = (await registerPage.errorNotice.innerText()).trim();

      await attachScreenshot(testInfo, registerPage.errorNotice, 'bug02a-mensagem-em-ingles');
      await attachText(testInfo, 'bug02a-mensagem', [`Mensagem exibida: ${shown}`]);

      expect.soft(shown, 'BUG-02a: a mensagem deveria estar em português').toContain('já está cadastrad');
    },
  );

  test('rejeita e-mail em formato inválido aceito pelo navegador (a@b)', async ({ registerPage }) => {
    await registerPage.register('a@b', strongPassword());

    await expect(registerPage.errorNotice).toContainText(messages.register.invalidEmail);
  });
});
