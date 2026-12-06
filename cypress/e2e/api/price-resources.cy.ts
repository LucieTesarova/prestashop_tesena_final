import { CombinationsClient } from '../../clients/combinations.client';
import { CurrenciesClient } from '../../clients/currencies.client';
import { defaultCombinationId, ProductsClient } from '../../clients/products.client';
import currencyData from '../../data/currency-data.json';
import discountData from '../../data/discount-data.json';

// API resources the UI price tests read their inputs from: availability and format.
// Prices themselves are verified in the UI tests, not here.
const DEFAULT_CURRENCY = 'CZK';

describe('Webservice API price resources', () => {
  it('Currencies resource returns the tested currencies with a conversion rate', { tags: '@regression' }, () => {
    new CurrenciesClient().getCurrencies().then(({ status, body }) => {
      expect(status, 'status').to.equal(200);
      const testedCurrencies = body.currencies.filter(({ iso_code }) => currencyData.currencies.includes(iso_code));
      expect(
        testedCurrencies.map(({ iso_code }) => iso_code),
        'ISO codes',
      ).to.have.members(currencyData.currencies);

      testedCurrencies.forEach(({ iso_code, active, conversion_rate, precision }) => {
        expect(Number(active), `${iso_code} active`).to.equal(1);
        expect(Number(conversion_rate), `${iso_code} conversion rate`).to.be.greaterThan(0);
        expect(Number.isInteger(Number(precision)), `${iso_code} precision is a whole number`).to.equal(true);
      });

      const defaultCurrency = testedCurrencies.find(({ iso_code }) => iso_code === DEFAULT_CURRENCY);
      expect(Number(defaultCurrency?.conversion_rate), `${DEFAULT_CURRENCY} conversion rate`).to.equal(1);
    });
  });

  discountData.products.forEach(({ productId }) => {
    it(`Products resource returns the price data of product ${productId}`, { tags: '@regression' }, () => {
      new ProductsClient().getProduct(productId).then(({ status, body }) => {
        expect(status, 'status').to.equal(200);
        expect(Number(body.product.id), 'product id').to.equal(productId);
        expect(Number(body.product.price), 'base price').to.be.greaterThan(0);
        // The field is missing for a product without combinations (default combination id 0).
        expect(Number.isInteger(defaultCombinationId(body.product)), 'default combination id').to.equal(true);
      });
    });
  });

  it('Combinations resource returns the price impact of a product default combination', { tags: '@regression' }, () => {
    // The first product of the dataset (the t-shirt, id 1) has combinations.
    const [{ productId }] = discountData.products;
    new ProductsClient().getProduct(productId).then((productResponse) => {
      const combinationId = defaultCombinationId(productResponse.body.product);
      expect(combinationId, 'default combination id').to.be.greaterThan(0);

      new CombinationsClient().getCombination(combinationId).then(({ status, body }) => {
        expect(status, 'status').to.equal(200);
        expect(Number(body.combination.id_product), 'product of the combination').to.equal(productId);
        expect(Number.isNaN(Number(body.combination.price)), 'price impact is a number').to.equal(false);
      });
    });
  });
});
