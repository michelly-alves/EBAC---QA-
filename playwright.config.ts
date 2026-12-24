import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

// Local: usa o Chrome instalado na máquina. No CI: usa o Chromium baixado pelo Playwright
// (`npx playwright install chromium`), porque o canal "chrome" não existe no runner.
const chrome = { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' };

export default defineConfig({
  testDir: './tests',
  globalSetup: './src/setup/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // O ambiente é compartilhado e tem lentidão intermitente (respostas de 0,4s a 30s+).
  // Um retry separa instabilidade do ambiente de falha real; o relatório marca o teste como "flaky".
  retries: process.env.CI ? 2 : 1,
  // Com 3+ workers o servidor passou a responder 502 Bad Gateway: 2 é o limite saudável do ambiente.
  workers: 2,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://lojaebac.ebaconline.art.br',
    locale: 'pt-BR',
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure',
    screenshot: 'on',
    video: process.env.VIDEO === 'on' ? 'on' : 'retain-on-failure',
  },
  projects: [
    { name: 'chrome', use: chrome, grepInvert: /@bug/ },
    // Os testes de bug ficam vermelhos até a correção, e a falha do bug se repete igual em toda tentativa.
    // A repetição existe por causa do servidor: um 502 numa etapa anterior impedia a reprodução
    // (3 dos 11 testes de bug na primeira execução no CI). Mais de uma só alongaria a execução.
    { name: 'bugs', use: chrome, grep: /@bug/, retries: 1 },
  ],
});
