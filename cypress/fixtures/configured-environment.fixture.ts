import { HomePage } from '../pages/home.page';

export interface EnvironmentOptions {
  /** ISO code of the shop language; defaults to `expose.language` from cypress.config.ts. */
  language?: string;
}

/** Sets the shop language for the rest of the test (stored by the shop in its cookie). */
export function configuredEnvironmentFixture({
  language = Cypress.expose('language') as string,
}: EnvironmentOptions = {}) {
  new HomePage().open().header.selectLanguage(language);
}
