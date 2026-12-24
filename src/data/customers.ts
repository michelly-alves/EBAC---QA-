export type Customer = {
  firstName: string;
  lastName: string;
  address: string;
  city: string;
  postcode: string;
  phone: string;
  email: string;
};

/** E-mail único por execução, no domínio reservado example.com (nunca entrega para ninguém). */
export function uniqueEmail(prefix = 'qa.aarin'): string {
  const random = Math.random().toString(36).slice(2, 7);
  return `${prefix}.${Date.now()}.${random}@example.com`;
}

/** Senha forte o bastante para o medidor de força do WooCommerce aceitar. */
export function strongPassword(): string {
  return `Qa@Aarin!${Math.random().toString(36).slice(2, 8)}X9`;
}

export function buildCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    firstName: 'Teste',
    lastName: 'Automação',
    address: 'Avenida Paulista, 1000',
    city: 'São Paulo',
    postcode: '01310-100',
    phone: '11999999999',
    email: uniqueEmail(),
    ...overrides,
  };
}

/** Conta usada nos cenários de login: vem do .env ou é criada pelo global setup. */
export const storeAccount = {
  username: process.env.LOJA_USER ?? '',
  password: process.env.LOJA_PASSWORD ?? '',
};
