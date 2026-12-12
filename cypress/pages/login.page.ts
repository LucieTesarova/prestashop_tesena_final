import { HeaderComponent } from './header.component';
import { HomePage } from './home.page';
import { RegistrationPage } from './registration.page';

export class LoginPage {
  readonly header: HeaderComponent;
  private readonly pageBody: string;
  private readonly emailInput: string;
  private readonly passwordInput: string;
  private readonly loginButton: string;
  private readonly createAccountLink: string;
  private readonly errorMessage: string;

  constructor() {
    this.header = new HeaderComponent();
    this.pageBody = 'body#authentication';
    this.emailInput = '#login-form #field-email';
    this.passwordInput = '#login-form #field-password';
    this.loginButton = '#submit-login';
    this.createAccountLink = '[data-link-action="display-register-form"]';
    // Temporary selector: the error has only semantic classes (listed in README for developers).
    this.errorMessage = '#content .login-form .help-block .alert-danger';
  }

  waitForPage() {
    cy.get(this.pageBody);
    return this;
  }

  typeEmail(email: string) {
    cy.get(this.emailInput).type(email, { log: false });
    return this;
  }

  typePassword(password: string) {
    cy.get(this.passwordInput).type(password, { log: false });
    return this;
  }

  /** The header sign-in link returns the customer to the page it was opened from (the home page). */
  clickLogin() {
    cy.get(this.loginButton).click();
    return new HomePage().waitForPage();
  }

  login(email: string, password: string) {
    return this.typeEmail(email).typePassword(password).clickLogin();
  }

  /** Submits credentials the shop rejects; the customer stays on the login page, which shows an error. */
  loginWithInvalidCredentials(email: string, password: string) {
    this.typeEmail(email).typePassword(password);
    cy.get(this.loginButton).click();
    cy.get(this.errorMessage);
    return this.waitForPage();
  }

  /** Error shown after a rejected sign-in (a text in the app language). */
  getErrorMessage() {
    return cy
      .get(this.errorMessage)
      .invoke('text')
      .then((text) => text.trim());
  }

  clickCreateAccount() {
    cy.get(this.createAccountLink).click();
    return new RegistrationPage().waitForPage();
  }
}
