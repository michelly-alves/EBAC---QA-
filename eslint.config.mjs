import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['node_modules/**', 'playwright-report/**', 'test-results/**'] },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      // Uma ação de Page Object sem await não é esperada: o teste segue e pode passar sem ter feito
      // nem verificado nada (falso positivo). A regra do plugin do Playwright só cobre expect/test.step.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
    },
  },
  {
    files: ['tests/**/*.spec.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // As asserções de login/cadastro ficam em helpers de Page Object; a regra precisa reconhecê-los.
      'playwright/expect-expect': ['error', { assertFunctionNames: ['expect', 'expectError', 'expectLoggedIn'] }],
      // Permite test.skip(condição, motivo) quando o ambiente não oferece a pré-condição; bloqueia .skip esquecido.
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
      'playwright/prefer-locator': 'error',
    },
  },
  prettier,
);
