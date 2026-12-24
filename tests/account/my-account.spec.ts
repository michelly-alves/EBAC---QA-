import { test, expect } from '../../src/fixtures/test';
import { buildCustomer, strongPassword } from '../../src/data/customers';
import { messages } from '../../src/data/messages';
import { showcaseProduct } from '../../src/data/products';
import { addAvailableItem } from '../../src/flows/purchase';

// Cada teste usa uma conta nova (fixture newCustomer): alterar dados e senha de uma conta
// compartilhada afetaria os outros testes.
test.describe('Minha conta', () => {
  test('alterar nome e nome de exibição: o painel passa a cumprimentar pelo novo nome', async ({
    newCustomer,
    accountDetailsPage,
    myAccountPage,
  }) => {
    await accountDetailsPage.goto();
    await expect(accountDetailsPage.email).toHaveValue(newCustomer.email);

    await accountDetailsPage.fillName('Ana', 'Souza', 'Ana QA');
    await accountDetailsPage.save();

    await expect(accountDetailsPage.firstName).toHaveValue('Ana');
    await expect(accountDetailsPage.lastName).toHaveValue('Souza');
    await expect(accountDetailsPage.displayName).toHaveValue('Ana QA');
    await myAccountPage.goto();
    await expect(myAccountPage.greeting).toContainText('Ana QA');
  });

  test('alterar a senha: a conta entra com a nova e recusa a antiga', async ({
    newCustomer,
    accountDetailsPage,
    myAccountPage,
    loginPage,
  }) => {
    const newPassword = strongPassword();

    await accountDetailsPage.goto();
    // Nome e sobrenome são obrigatórios no mesmo formulário; a conta nova ainda não os tem.
    await accountDetailsPage.fillName('Ana', 'Souza', 'Ana QA');
    await accountDetailsPage.fillPasswordChange(newCustomer.password, newPassword);
    await accountDetailsPage.save();

    await myAccountPage.logoutLink.click();
    await expect(loginPage.form).toBeVisible();

    await loginPage.login(newCustomer.email, newCustomer.password);
    await loginPage.expectError(messages.login.wrongPassword(newCustomer.email));

    await loginPage.login(newCustomer.email, newPassword);
    await myAccountPage.expectLoggedIn();
  });

  test('endereço de faturamento salvo aparece em Endereços e vem preenchido no checkout', async ({
    newCustomer,
    addressesPage,
    productPage,
    checkoutPage,
  }) => {
    const address = buildCustomer({ email: newCustomer.email });

    await test.step('salvar o endereço de faturamento', async () => {
      await addressesPage.gotoEdit('faturamento');
      await addressesPage.fillAddress(address);
      await addressesPage.save();

      await expect(addressesPage.billingAddress).toContainText(`${address.firstName} ${address.lastName}`);
      await expect(addressesPage.billingAddress).toContainText(address.address);
      await expect(addressesPage.billingAddress).toContainText(address.postcode);
    });

    await test.step('o checkout já vem com o endereço salvo', async () => {
      await addAvailableItem(productPage, showcaseProduct.slug);
      await checkoutPage.goto();
      await checkoutPage.expectLoaded();

      await expect(checkoutPage.firstName).toHaveValue(address.firstName);
      await expect(checkoutPage.lastName).toHaveValue(address.lastName);
      await expect(checkoutPage.address).toHaveValue(address.address);
      await expect(checkoutPage.city).toHaveValue(address.city);
      await expect(checkoutPage.postcode).toHaveValue(address.postcode);
      await expect(checkoutPage.phone).toHaveValue(address.phone);
      await expect(checkoutPage.email).toHaveValue(newCustomer.email);
    });
  });

  test('endereço de entrega salvo aparece em Endereços', async ({ newCustomer, addressesPage }) => {
    const address = buildCustomer({ firstName: 'Entrega', address: 'Rua Augusta, 500', email: newCustomer.email });

    await addressesPage.gotoEdit('entrega');
    await addressesPage.fillAddress(address);
    await addressesPage.save();

    await expect(addressesPage.shippingAddress).toContainText(`${address.firstName} ${address.lastName}`);
    await expect(addressesPage.shippingAddress).toContainText(address.address);
    await expect(addressesPage.shippingAddress).toContainText(address.postcode);
  });
});
