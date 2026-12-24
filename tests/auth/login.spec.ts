import { test, expect } from '../../src/fixtures/test';
import { storeAccount } from '../../src/data/customers';
import { messages } from '../../src/data/messages';

test.describe('Login - Minha conta', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('realiza login com credenciais válidas', { tag: '@smoke' }, async ({ loginPage, myAccountPage }) => {
    await loginPage.login(storeAccount.username, storeAccount.password);

    await myAccountPage.expectLoggedIn(storeAccount.username.split('@')[0]);
    await expect(loginPage.form).toBeHidden();
  });

  // Os dois testes abaixo registram que a mensagem muda conforme o e-mail tem ou não conta:
  // dá para descobrir quem é cliente da loja (enumeração de contas, ver Observações no README).
  test('exibe erro para senha incorreta de usuário existente', async ({ loginPage }) => {
    await loginPage.login(storeAccount.username, 'senha-errada-123');

    await loginPage.expectError(messages.login.wrongPassword(storeAccount.username));
  });

  test('exibe erro para e-mail não cadastrado', async ({ loginPage }) => {
    await loginPage.login('usuario.inexistente.qa@example.com', 'qualquer123');

    await loginPage.expectError(messages.login.unknownEmail);
  });
});
