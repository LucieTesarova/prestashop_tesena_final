import { getPriceInputs } from '../../clients/products.client';
import currencyData from '../../data/currency-data.json';
import discountData from '../../data/discount-data.json';
import { configuredEnvironmentFixture } from '../../fixtures/configured-environment.fixture';
import { ProductDetailPage } from '../../pages/product-detail.page';
import { calculateExpectedPrice } from '../../utils/price';

// Smoke scenario of the strategy: a product with a -20 % discount converted to another currency.
// The first product of the dataset is the discounted t-shirt (id 1).
const [smokeProduct] = discountData.products;
const SMOKE_CURRENCY = 'EUR';

/** Opens the product, switches the currency and verifies the displayed price (and regular price of a discounted product). */
function verifyPriceAfterCurrencySwitch(productId: number, discountPercent: number, isoCode: string) {
  getPriceInputs(productId, isoCode).then((inputs) => {
    const expectedPrice = calculateExpectedPrice({
      basePrice: inputs.basePrice,
      combinationImpact: inputs.combinationImpact,
      conversionRate: inputs.conversionRate,
      precision: inputs.precision,
      taxRatePercent: discountData.taxRatePercent,
      discountPercent: discountPercent,
    });
    // The regular price is the price without the discount.
    const expectedRegularPrice = calculateExpectedPrice({
      basePrice: inputs.basePrice,
      combinationImpact: inputs.combinationImpact,
      conversionRate: inputs.conversionRate,
      precision: inputs.precision,
      taxRatePercent: discountData.taxRatePercent,
      discountPercent: 0,
    });
    const productPage = new ProductDetailPage().open(productId);

    productPage.header.selectCurrency(inputs.currencyId);

    productPage.header.getSelectedCurrency().should('equal', isoCode);
    productPage.getPrice().should('equal', expectedPrice);
    if (discountPercent > 0) {
      productPage.getRegularPrice().should('equal', expectedRegularPrice);
    }
  });
}

describe('Product price and currency', () => {
  beforeEach(() => {
    configuredEnvironmentFixture();
  });

  // Tags are written literally: @cypress/grep (grepFilterSpecs) reads them from the source code.
  it(
    `Product ${smokeProduct.productId} shows the expected price after switching to ${SMOKE_CURRENCY}`,
    { tags: ['@smoke', '@regression'] },
    () => {
      verifyPriceAfterCurrencySwitch(smokeProduct.productId, smokeProduct.discountPercent, SMOKE_CURRENCY);
    },
  );

  discountData.products.forEach(({ productId, discountPercent }) => {
    currencyData.currencies
      .filter((isoCode) => !(productId === smokeProduct.productId && isoCode === SMOKE_CURRENCY))
      .forEach((isoCode) => {
        it(`Product ${productId} shows the expected price after switching to ${isoCode}`, { tags: '@regression' }, () => {
          verifyPriceAfterCurrencySwitch(productId, discountPercent, isoCode);
        });
      });
  });

  discountData.products
    .filter(({ discountPercent }) => discountPercent > 0)
    .forEach(({ productId, discountPercent }) => {
      it(`Discounted product ${productId} shows its discount percent`, { tags: '@regression' }, () => {
        new ProductDetailPage().open(productId).getDiscountPercent().should('equal', discountPercent);
      });
    });
});
