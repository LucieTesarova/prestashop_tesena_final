import { getPriceInputs } from '../../clients/products.client';
import checkoutData from '../../data/checkout-data.json';
import discountData from '../../data/discount-data.json';
import { type CartProduct, checkoutReadyFixture } from '../../fixtures/checkout-ready.fixture';
import { ShoppingCartPage } from '../../pages/shopping-cart.page';
import { buildUniqueCustomer } from '../../utils/customer';
import { calculateExpectedPrice, calculateUnroundedPrice, roundPrice } from '../../utils/price';

const { currency, address, scenarios } = checkoutData;

type CheckoutScenario = (typeof scenarios)[number];

interface ExpectedLine extends CartProduct {
  /** Line total as shown in the cart (rounded). */
  lineTotal: number;
  /** Line total before rounding; the shop rounds the cart total only once, from these. */
  unroundedLineTotal: number;
}

// The first scenario of the dataset (product 1, "My carrier") is the smoke test.
const [smokeScenario, ...regressionScenarios] = scenarios;

// Scenarios in quarantine (by label): flaky at least 2x in 10 runs, they run only in the nightly quarantine job.
// "products 1 and 6": the address field is sometimes disabled when typing starts after the country change
// (cause not found yet, see README).
const QUARANTINED_SCENARIOS = ['products 1 and 6, My carrier'];

/** Discount of a checkout product, manually verified in discount-data.json (not available to the read-only API key). */
function discountPercentOf(productId: number) {
  const product = discountData.products.find((candidate) => candidate.productId === productId);
  if (!product) {
    throw new Error(`discount-data.json does not contain product ${productId} used in checkout-data.json`);
  }
  return product.discountPercent;
}

/**
 * Fills the cart as a guest, verifies its lines and subtotal, goes through checkout to the payment step and
 * verifies the shipping price and the total. The order is not completed (the shop has no payment method).
 */
function verifyCheckout({ products, carrierId, shippingPrice }: CheckoutScenario) {
  // A guest with a unique e-mail: accounts and orders cannot be cleaned up. No password is used.
  const guest = buildUniqueCustomer();
  checkoutReadyFixture({ products, currency });

  const expectedLines: ExpectedLine[] = [];
  let precision = 0;
  products.forEach(({ productId, quantity }) => {
    getPriceInputs(productId, currency).then((inputs) => {
      precision = inputs.precision;
      const calculation = {
        basePrice: inputs.basePrice,
        combinationImpact: inputs.combinationImpact,
        conversionRate: inputs.conversionRate,
        taxRatePercent: discountData.taxRatePercent,
        discountPercent: discountPercentOf(productId),
        quantity,
      };
      expectedLines.push({
        productId,
        quantity,
        // The shop rounds the line total (unrounded unit price x quantity).
        lineTotal: calculateExpectedPrice({ ...calculation, precision: inputs.precision }),
        unroundedLineTotal: calculateUnroundedPrice(calculation),
      });
    });
  });

  cy.wrap(null, { log: false }).then(() => {
    // The subtotal is the sum of the rounded line totals, but the total is rounded only once from the unrounded
    // prices and the shipping: with more lines the two can differ by 0.01 (shop's behaviour, see README).
    const subtotal = roundPrice(
      expectedLines.reduce((sum, { lineTotal }) => sum + lineTotal, 0),
      precision,
    );
    const total = roundPrice(
      expectedLines.reduce((sum, { unroundedLineTotal }) => sum + unroundedLineTotal, 0) + shippingPrice,
      precision,
    );
    const cartPage = new ShoppingCartPage().open();

    expectedLines.forEach(({ productId, quantity, lineTotal }) => {
      cartPage.getQuantity(productId).should('equal', quantity);
      cartPage.getItemTotal(productId).should('equal', lineTotal);
    });
    cartPage.getSubtotal().should('equal', subtotal);

    const paymentPage = cartPage
      .clickProceedToCheckout()
      .fillPersonalData(guest)
      .clickContinue()
      .fillAddress(address)
      .clickContinue()
      .selectShippingMethod(carrierId)
      .clickContinue();

    // A free carrier shows a text instead of a price (e.g. 'Free'); parsePrice reads it as 0.
    paymentPage.getShippingPrice().should('equal', shippingPrice);
    paymentPage.getTotalPrice().should('equal', total);
  });
}

describe('Purchase process', () => {
  // The order cannot be completed (the shop has no payment method): the flow ends at the payment step.
  // Tags are written literally: @cypress/grep (grepFilterSpecs) reads them from the source code.
  it(
    'Guest goes through checkout to the payment step with the expected cart, shipping and total',
    { tags: ['@smoke', '@regression', '@e2e'] },
    () => {
      verifyCheckout(smokeScenario);
    },
  );

  // TEMPORARY (branch test/pipeline-failure-check, never merge): fails on the first attempt and passes on the retry,
  // so the pipeline marks it as flaky (job summary, run-summary.json, Allure, Teams count).
  it('TEMP pipeline check: passes only on retry', { tags: ['@smoke', '@regression'] }, () => {
    expect(Cypress.currentRetry, 'attempt').to.be.greaterThan(0);
  });

  regressionScenarios.forEach((scenario) => {
    const tags = QUARANTINED_SCENARIOS.includes(scenario.label)
      ? ['@regression', '@e2e', '@quarantine']
      : ['@regression', '@e2e'];
    it(
      `Guest goes through checkout (${scenario.label}) to the payment step with the expected cart, shipping and total`,
      { tags },
      () => {
        verifyCheckout(scenario);
      },
    );
  });
});
