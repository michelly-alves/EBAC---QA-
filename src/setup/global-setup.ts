import { chromium, type FullConfig } from '@playwright/test';
import { strongPassword, uniqueEmail } from '../data/customers';
import { MyAccountPage } from '../pages/MyAccountPage';
import { RegisterPage } from '../pages/RegisterPage';

/**
 * Garante uma conta para os cenários de login.
 * Se LOJA_USER/LOJA_PASSWORD não estiverem no .env, cadastra uma conta nova e a expõe aos workers
 * (variáveis definidas aqui são herdadas por eles). Assim a suíte roda direto após o clone.
 */
export default async function globalSetup(config: FullConfig) {
  if (process.env.LOJA_USER && process.env.LOJA_PASSWORD) return;

  const { baseURL, channel } = config.projects[0].use;
  const browser = await chromium.launch({ channel });
  try {
    const page = await browser.newPage({ baseURL });
    const email = uniqueEmail('qa.setup');
    const password = strongPassword();
    const registerPage = new RegisterPage(page);
    await registerPage.goto();
    await registerPage.register(email, password);
    await new MyAccountPage(page).expectLoggedIn();
    process.env.LOJA_USER = email;
    process.env.LOJA_PASSWORD = password;
    console.log(`[setup] Conta de teste criada para os cenários de login: ${email}`);
  } finally {
    await browser.close();
  }
}
