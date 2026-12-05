import { LoginPage } from './login.page';

export class HeaderComponent {
  private readonly signInLink: string;
  private readonly languageDropdown: string;
  private readonly languageSelector: string;

  constructor() {
    // Temporary selector: the link has no stable locator (listed in README for developers).
    this.signInLink = '#_desktop_user_info .user-info a';
    this.languageDropdown = '#_desktop_language_selector [data-toggle="dropdown"]';
    this.languageSelector = '#_desktop_language_selector';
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
}
