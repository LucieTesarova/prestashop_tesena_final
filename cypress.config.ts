import { config as loadDotenv } from 'dotenv';
import { defineConfig } from 'cypress';
import { plugin as cypressGrepPlugin } from '@cypress/grep/plugin';
import { allureCypress } from 'allure-cypress/reporter';
import {
  appendToRunSummary,
  deleteVideoIfNoFailure,
  resetRunSummary,
  summarizeSpec,
  writeFlakyToJobSummary,
} from './cypress/utils/run-summary';

// Local runs read secrets from .env; in CI they come from GitHub Secrets as CYPRESS_* variables.
loadDotenv({ quiet: true });

const isCi = Boolean(process.env.CI);

// Secrets stay in `env` (read in tests via cy.env([...])), never in `expose`.
const SECRET_ENV_NAMES = ['API_KEY', 'CUSTOMER_EMAIL', 'CUSTOMER_PASSWORD'] as const;

export default defineConfig({
  defaultCommandTimeout: 10000,
  pageLoadTimeout: 30000,
  viewportWidth: 1280,
  viewportHeight: 800,
  retries: { runMode: isCi ? 1 : 0, openMode: 0 },
  video: isCi,
  screenshotOnRunFailure: true,
  // Public (non-secret) values, read in tests via Cypress.expose(...).
  expose: {
    apiUrl: 'https://prestashop.tesena.com/api',
    language: 'en',
  },
  e2e: {
    baseUrl: 'https://prestashop.tesena.com',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    setupNodeEvents(on, config) {
      // Cypress maps CYPRESS_* variables of its own process to `env`; values loaded by dotenv
      // in this config process are added here explicitly.
      for (const name of SECRET_ENV_NAMES) {
        const value = process.env[`CYPRESS_${name}`];
        if (value) {
          config.env[name] = value;
        }
      }

      cypressGrepPlugin(config);

      const allurePlugin = allureCypress(on, config, {
        resultsDir: 'allure-results',
        videoOnFailOnly: true,
      });

      on('before:run', () => {
        resetRunSummary(config.projectRoot);
      });

      // Cypress allows only one handler per event, so the Allure handler is called from ours.
      on('after:spec', (spec, results) => {
        allurePlugin.onAfterSpec(spec, results);

        const tests = summarizeSpec(spec, results);
        appendToRunSummary(config.projectRoot, tests);
        writeFlakyToJobSummary(tests);
        deleteVideoIfNoFailure(results);
      });

      return config;
    },
  },
});
