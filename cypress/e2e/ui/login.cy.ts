import { configuredEnvironmentFixture } from '../../fixtures/configured-environment.fixture';
import { HomePage } from '../../pages/home.page';
import { IdentityPage } from '../../pages/identity.page';
import { buildUniqueCustomer } from '../../utils/customer';

describe('Login', () => {
  beforeEach(() => {
    configuredEnvironmentFixture();
  });

  it('Registered customer signs in with valid credentials', { tags: ['@smoke', '@regression'] }, () => {
    cy.env(['CUSTOMER_EMAIL', 'CUSTOMER_PASSWORD'], { log: false }).then(({ CUSTOMER_EMAIL, CUSTOMER_PASSWORD }) => {
      new HomePage().open().header.clickSignIn().login(CUSTOMER_EMAIL, CUSTOMER_PASSWORD);

      // Compared without printing the value: the e-mail of the dedicated account is a secret.
      new IdentityPage()
        .open()
        .customerForm.getEmail()
        .then((signedInEmail) => {
          expect(signedInEmail === CUSTOMER_EMAIL, 'e-mail of the signed-in account is the dedicated account').to.equal(
            true,
          );
        });
    });
  });

  // Negative scenarios verify the signed-out state (independent of the language) and that an error is shown;
  // the text of the error is not compared. Empty or malformed values are stopped by the browser (HTML5 validation).
  it('Registered customer with a wrong password stays signed out', { tags: '@regression' }, () => {
    // A random password, never the real one; a failed sign-in does not change the dedicated account.
    const { password: wrongPassword } = buildUniqueCustomer();
    cy.env(['CUSTOMER_EMAIL'], { log: false }).then(({ CUSTOMER_EMAIL }) => {
      const loginPage = new HomePage()
        .open()
        .header.clickSignIn()
        .loginWithInvalidCredentials(CUSTOMER_EMAIL, wrongPassword);

      loginPage.header.isCustomerSignedIn().should('equal', false);
      loginPage.getErrorMessage().should('not.be.empty');
    });
  });

  it('Unregistered e-mail cannot sign in', { tags: '@regression' }, () => {
    // A unique e-mail that has never been registered.
    const { email, password } = buildUniqueCustomer();
    const loginPage = new HomePage().open().header.clickSignIn().loginWithInvalidCredentials(email, password);

    loginPage.header.isCustomerSignedIn().should('equal', false);
    loginPage.getErrorMessage().should('not.be.empty');
  });
});
