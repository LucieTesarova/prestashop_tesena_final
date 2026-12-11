import productData from '../../data/product-data.json';
import { configuredEnvironmentFixture } from '../../fixtures/configured-environment.fixture';
import { HomePage } from '../../pages/home.page';

// A search query is the product name (manually verified in product-data.json); results are matched by product id.
describe('Product search', () => {
  beforeEach(() => {
    configuredEnvironmentFixture();
  });

  productData.products.forEach(({ query, productId }) => {
    it(`Search for "${query}" shows product ${productId} in the results`, { tags: '@regression' }, () => {
      new HomePage().open().header.searchFor(query).getProductIds().should('include', productId);
    });

    it(`Search result of "${query}" opens the detail of product ${productId}`, { tags: '@regression' }, () => {
      new HomePage().open().header.searchFor(query).clickProduct(productId).getProductId().should('equal', productId);
    });
  });
});
