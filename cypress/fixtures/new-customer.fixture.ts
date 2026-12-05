import { HomePage } from '../pages/home.page';
import { buildUniqueCustomer } from '../utils/customer';

/** Registers a new customer with a unique e-mail through the UI; the customer stays signed in. */
export function newCustomerFixture() {
  const customer = buildUniqueCustomer();
  new HomePage().open().header.clickSignIn().clickCreateAccount().register(customer);
  return cy.wrap(customer, { log: false });
}
