import { HomePage } from './home.page';
import { RegistrationPage } from './registration.page';

export class LoginPage {
  private readonly pageBody: string;
  private readonly emailInput: string;
  private readonly passwordInput: string;
  private readonly loginButton: string;
  private readonly createAccountLink: string;

  constructor() {
    this.pageBody = 'body#authentication';
    this.emailInput = '#login-form #field-email';
    this.passwordInput = '#login-form #field-password';
    this.loginButton = '#submit-login';
    this.createAccountLink = '[data-link-action="display-register-form"]';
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

  clickCreateAccount() {
    cy.get(this.createAccountLink).click();
    return new RegistrationPage().waitForPage();
  }
}
