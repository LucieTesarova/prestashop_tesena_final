import { HomePage } from '../pages/home.page';

/**
 * Signs in the dedicated customer account (credentials from secrets) and caches the session across specs.
 * No test modifies this account, so several tests may use it at the same time.
 */
export function loggedInCustomerFixture() {
  cy.session(
    'dedicated-customer',
    () => {
      cy.env(['CUSTOMER_EMAIL', 'CUSTOMER_PASSWORD'], { log: false }).then(({ CUSTOMER_EMAIL, CUSTOMER_PASSWORD }) => {
        new HomePage().open().header.clickSignIn().login(CUSTOMER_EMAIL, CUSTOMER_PASSWORD);
      });
    },
    {
      cacheAcrossSpecs: true,
      // The identity page answers 200 only to a signed-in customer (otherwise it redirects to login).
      // Yielding false marks the session as invalid and setup runs again.
      validate() {
        cy.request({ url: '/index.php?controller=identity', followRedirect: false, log: false }).then(
          (response) => response.status === 200,
        );
      },
    },
  );
}
