import { LoginPage } from './login.page';

export class HeaderComponent {
  private readonly signInLink: string;
  private readonly languageDropdown: string;
  private readonly languageSelector: string;
  private readonly currencyDropdown: string;
  private readonly currencySelector: string;

  constructor() {
    // Temporary selector: the link has no stable locator (listed in README for developers).
    this.signInLink = '#_desktop_user_info .user-info a';
    this.languageDropdown = '#_desktop_language_selector [data-toggle="dropdown"]';
    this.languageSelector = '#_desktop_language_selector';
    this.currencyDropdown = '#_desktop_currency_selector [data-toggle="dropdown"]';
    this.currencySelector = '#_desktop_currency_selector';
  }

  clickSignIn() {
    cy.get(this.signInLink).click();
    return new LoginPage().waitForPage();
  }

  /** Switches the shop language by ISO code (e.g. 'en', 'cs') and waits until the page is reloaded in it. */
  selectLanguage(isoCode: string) {
    cy.get(this.languageDropdown).click();
    cy.get(`${this.languageSelector} a[data-iso-code="${isoCode}"]`).click();
    cy.get(`${this.languageSelector} option[selected][data-iso-code="${isoCode}"]`);
    return this;
  }

  /**
   * Switches the currency by its id from the API (the links carry only `id_currency` in their URL, no stable
   * attribute; temporary selector listed in README) and waits until the page is reloaded with it.
   * The customer stays on the same page.
   */
  selectCurrency(currencyId: number) {
    const currencyLink = `a[href$="id_currency=${currencyId}"]`;
    cy.get(this.currencyDropdown).click();
    cy.get(`${this.currencySelector} ${currencyLink}`).click();
    cy.get(`${this.currencySelector} li.current ${currencyLink}`);
    return this;
  }

  /** ISO code of the selected currency (e.g. 'EUR') from the shop's JavaScript object, independent of the language. */
  getSelectedCurrency() {
    return cy.window({ log: false }).its('prestashop.currency.iso_code');
  }
}
