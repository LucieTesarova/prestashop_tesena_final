import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import pluginCypress from 'eslint-plugin-cypress';
import pluginMocha from 'eslint-plugin-mocha';
import globals from 'globals';

export default defineConfig(
  {
    ignores: ['node_modules/', 'allure-results/', 'allure-report/', '.allure/', 'cypress/screenshots/', 'cypress/videos/'],
  },
  tseslint.configs.recommended,
  {
    files: ['cypress.config.ts', 'eslint.config.mjs', 'allurerc.mjs'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['cypress/**/*.ts'],
    extends: [pluginCypress.configs.recommended],
    plugins: {
      mocha: pluginMocha,
    },
    rules: {
      // Rules required by the test automation strategy (CI/CD design, part 1).
      'cypress/no-unnecessary-waiting': 'error',
      'cypress/no-force': 'error',
      'cypress/no-async-tests': 'error',
      'mocha/no-exclusive-tests': 'error',
      // Reports .skip, xit and this.skip(); an unstable test is tagged @quarantine instead.
      'mocha/no-pending-tests': 'error',
    },
  },
);
