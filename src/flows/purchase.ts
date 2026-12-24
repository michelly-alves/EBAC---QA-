import { type Customer } from '../data/customers';
import { type CheckoutPage, type PaymentMethod } from '../pages/CheckoutPage';
import { type OrderReceivedPage } from '../pages/OrderReceivedPage';
import { type ProductPage, type SelectedVariation } from '../pages/ProductPage';

/**
 * Passos reutilizados pelos specs que precisam de um pedido como pré-condição.
 * O fluxo completo, passo a passo e com asserções em cada etapa, fica em purchase-flow.spec.ts.
 */
export async function addAvailableItem(
  productPage: ProductPage,
  slug: string,
  minStock = 1,
): Promise<SelectedVariation> {
  await productPage.goto(slug);
  const item = await productPage.selectAvailableVariation(minStock);
  await productPage.addToCart();
  return item;
}

export async function placeOrder(
  checkoutPage: CheckoutPage,
  orderReceivedPage: OrderReceivedPage,
  customer: Customer,
  payment: PaymentMethod = 'Transferência bancária',
): Promise<string> {
  await checkoutPage.goto();
  await checkoutPage.expectLoaded();
  await checkoutPage.fillBilling(customer);
  await checkoutPage.selectPayment(payment);
  await checkoutPage.acceptTerms();
  await checkoutPage.placeOrder();
  return orderReceivedPage.orderId();
}
