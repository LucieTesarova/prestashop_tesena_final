import { configuredEnvironmentFixture } from '../../fixtures/configured-environment.fixture';
import { HomePage } from '../../pages/home.page';
import { IdentityPage } from '../../pages/identity.page';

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
});
