import { configuredEnvironmentFixture } from '../../fixtures/configured-environment.fixture';
import { newCustomerFixture } from '../../fixtures/new-customer.fixture';
import { IdentityPage } from '../../pages/identity.page';

describe('Registration', () => {
  beforeEach(() => {
    configuredEnvironmentFixture();
  });

  it('New customer registers with a unique e-mail', { tags: '@regression' }, () => {
    newCustomerFixture().then((customer) => {
      const { customerForm } = new IdentityPage().open();

      customerForm.getFirstName().should('equal', customer.firstName);
      customerForm.getLastName().should('equal', customer.lastName);
      customerForm.getEmail().should('equal', customer.email);
    });
  });
});
