import { expect, type Locator } from '@playwright/test';

/**
 * Espera o elemento parar de mudar de posição.
 * Necessário em telas com layout shift (ex.: medidor de força de senha do cadastro
 * empurra o botão "Register" para baixo e o clique cai no vazio — ver BUG-01 no README).
 */
export async function waitForStablePosition(locator: Locator, { interval = 300, timeout = 10_000 } = {}) {
  let previous: number | undefined;
  await expect
    .poll(
      async () => {
        const box = await locator.boundingBox();
        const current = box ? Math.round(box.y) : -1;
        const stable = current === previous;
        previous = current;
        return stable;
      },
      { intervals: [interval], timeout, message: 'elemento continuou mudando de posição' },
    )
    .toBe(true);
}
