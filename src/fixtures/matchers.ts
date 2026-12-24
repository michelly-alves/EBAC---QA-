import { expect as baseExpect, type Locator } from '@playwright/test';
import { formatBRL, toCents } from '../utils/money';

export const expect = baseExpect.extend({
  /**
   * Compara um valor em reais exibido na tela com o esperado em centavos.
   * Web-first, como as asserções nativas: relê o elemento até bater ou estourar o timeout,
   * em vez de ler uma vez e arriscar o valor de antes de a página se atualizar.
   * Na falha, mostra esperado e recebido em reais.
   */
  async toHaveCents(locator: Locator, expected: number, options?: { timeout?: number }) {
    const isNot = this.isNot;
    let received: number | undefined;
    let lastText: string | undefined;
    let pass: boolean;
    try {
      await baseExpect
        .poll(async () => {
          received = undefined;
          lastText = undefined;
          // Um erro aqui dentro encerraria o poll na hora. Elemento ausente ou sem valor
          // legível (ex.: "—" enquanto carrega) não conta como igual nem como diferente:
          // devolve null, e a leitura se repete até o timeout.
          try {
            lastText = await locator.innerText({ timeout: 1_000 });
            received = toCents(lastText);
          } catch {
            return null;
          }
          return received === expected;
        }, options)
        .toBe(!isNot);
      pass = !isNot;
    } catch {
      pass = isNot;
    }

    return {
      name: 'toHaveCents',
      pass,
      expected,
      actual: received,
      message: () =>
        this.utils.matcherHint('toHaveCents', undefined, undefined, { isNot }) +
        '\n\n' +
        `Locator: ${locator}\n` +
        `Expected: ${isNot ? 'not ' : ''}${this.utils.printExpected(formatBRL(expected))}\n` +
        `Received: ${
          received !== undefined
            ? this.utils.printReceived(formatBRL(received))
            : `(nenhum valor lido${lastText === undefined ? '' : `: "${lastText}"`})`
        }`,
    };
  },
});
