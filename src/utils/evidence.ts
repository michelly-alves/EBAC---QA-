import { type Locator, type Page, type TestInfo } from '@playwright/test';

/** Anexa um screenshot nomeado ao relatório (página inteira ou só o elemento). */
export async function attachScreenshot(testInfo: TestInfo, target: Page | Locator, name: string) {
  const body = 'goto' in target ? await target.screenshot({ fullPage: true }) : await target.screenshot();
  await testInfo.attach(name, { body, contentType: 'image/png' });
}

/** Anexa um texto (medições, mensagens capturadas) como evidência. */
export async function attachText(testInfo: TestInfo, name: string, lines: string[]) {
  await testInfo.attach(name, { body: lines.join('\n') + '\n', contentType: 'text/plain' });
}
