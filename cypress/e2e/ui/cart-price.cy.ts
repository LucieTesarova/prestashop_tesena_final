import { getPriceInputs } from '../../clients/products.client';
import currencyData from '../../data/currency-data.json';
import discountData from '../../data/discount-data.json';
import { configuredEnvironmentFixture } from '../../fixtures/configured-environment.fixture';
import { productInCartFixture } from '../../fixtures/product-in-cart.fixture';
import { ShoppingCartPage } from '../../pages/shopping-cart.page';
import { calculateExpectedPrice } from '../../utils/price';

// The first product of the dataset: the discounted t-shirt (id 1).
const [cartProduct] = discountData.products;
const QUANTITY = 2;

describe('Cart price and currency', () => {
  currencyData.currencies.forEach((isoCode) => {
    it(`Cart shows the discounted price of ${QUANTITY} pieces of product ${cartProduct.productId} in ${isoCode}`, { tags: '@regression' }, () => {
      const { productId, discountPercent } = cartProduct;
      configuredEnvironmentFixture({ currency: isoCode });
      productInCartFixture({ productId, quantity: QUANTITY });

      getPriceInputs(productId, isoCode).then((inputs) => {
        const unitPrice = calculateExpectedPrice({
          basePrice: inputs.basePrice,
          combinationImpact: inputs.combinationImpact,
          conversionRate: inputs.conversionRate,
          precision: inputs.precision,
          taxRatePercent: discountData.taxRatePercent,
          discountPercent: discountPercent,
        });
        // The shop rounds the line total (unrounded unit price x quantity), e.g. CZK 23.1352 x 2 = 46.27, not 23.14 x 2.
        const lineTotal = calculateExpectedPrice({
          basePrice: inputs.basePrice,
          combinationImpact: inputs.combinationImpact,
          conversionRate: inputs.conversionRate,
          precision: inputs.precision,
          taxRatePercent: discountData.taxRatePercent,
          discountPercent: discountPercent,
          quantity: QUANTITY,
        });
        const cartPage = new ShoppingCartPage().open();

        cartPage.getQuantity(productId).should('equal', QUANTITY);
        cartPage.getItemPrice(productId).should('equal', unitPrice);
        cartPage.getItemTotal(productId).should('equal', lineTotal);
        cartPage.getSubtotal().should('equal', lineTotal);
      });
    });
  });
});
