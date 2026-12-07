import { getPriceInputs } from '../../clients/products.client';
import checkoutData from '../../data/checkout-data.json';
import discountData from '../../data/discount-data.json';
import { checkoutReadyFixture } from '../../fixtures/checkout-ready.fixture';
import { ShoppingCartPage } from '../../pages/shopping-cart.page';
import { buildUniqueCustomer } from '../../utils/customer';
import { calculateExpectedPrice, roundPrice } from '../../utils/price';

const { productId, quantity, currency, carrierId, shippingPrice, address } = checkoutData;

// Discount of the checkout product, manually verified in discount-data.json (not available to the read-only API key).
const checkoutProduct = discountData.products.find((product) => product.productId === productId);
if (!checkoutProduct) {
  throw new Error(`discount-data.json does not contain product ${productId} used in checkout-data.json`);
}

describe('Purchase process', () => {
  // The order cannot be completed (the shop has no payment method): the flow ends at the payment step.
  // Tags are written literally: @cypress/grep (grepFilterSpecs) reads them from the source code.
  it(
    'Guest goes through checkout to the payment step with the expected cart, shipping and total',
    { tags: ['@smoke', '@regression', '@e2e'] },
    () => {
      // A guest with a unique e-mail: accounts and orders cannot be cleaned up. No password is used.
      const guest = buildUniqueCustomer();
      checkoutReadyFixture({ productId, quantity, currency });

      getPriceInputs(productId, currency).then((inputs) => {
        const lineTotal = calculateExpectedPrice({
          basePrice: inputs.basePrice,
          combinationImpact: inputs.combinationImpact,
          conversionRate: inputs.conversionRate,
          precision: inputs.precision,
          taxRatePercent: discountData.taxRatePercent,
          discountPercent: checkoutProduct.discountPercent,
          quantity: quantity,
        });
        const cartPage = new ShoppingCartPage().open();

        cartPage.getQuantity(productId).should('equal', quantity);
        cartPage.getItemTotal(productId).should('equal', lineTotal);
        cartPage.getSubtotal().should('equal', lineTotal);

        const paymentPage = cartPage
          .clickProceedToCheckout()
          .fillPersonalData(guest)
          .clickContinue()
          .fillAddress(address)
          .clickContinue()
          .selectShippingMethod(carrierId)
          .clickContinue();

        paymentPage.getShippingPrice().should('equal', shippingPrice);
        paymentPage.getTotalPrice().should('equal', roundPrice(lineTotal + shippingPrice, inputs.precision));
      });
    },
  );
});
