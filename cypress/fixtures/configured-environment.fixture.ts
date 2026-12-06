import { CurrenciesClient } from '../clients/currencies.client';
import { HomePage } from '../pages/home.page';

export interface EnvironmentOptions {
  /** ISO code of the shop language; defaults to `expose.language` from cypress.config.ts. */
  language?: string;
  /** ISO code of the currency (e.g. 'EUR'); without it the shop's default currency is kept. */
  currency?: string;
}

/** Sets the shop language (and optionally the currency) for the rest of the test (stored by the shop in its cookie). */
export function configuredEnvironmentFixture({
  language = Cypress.expose('language') as string,
  currency,
}: EnvironmentOptions = {}) {
  const { header } = new HomePage().open();
  header.selectLanguage(language);
  if (currency) {
    new CurrenciesClient().getCurrency(currency).then(({ id }) => {
      header.selectCurrency(id);
    });
  }
}
