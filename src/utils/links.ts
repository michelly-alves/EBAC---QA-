import { type Locator } from '@playwright/test';

/**
 * Status HTTP da página para onde o link aponta, já seguindo redirecionamentos.
 * A requisição usa os cookies da página, então vale também para destinos que dependem da sessão.
 */
export async function linkTargetStatus(link: Locator): Promise<number> {
  const href = await link.getAttribute('href');
  if (!href || href === '#') throw new Error(`Link sem destino: href="${href}"`);
  const response = await link.page().request.get(href);
  return response.status();
}
