import { findCombinationId } from '../../clients/combinations.client';
import { getStockQuantity } from '../../clients/stock-availables.client';
import productDetailData from '../../data/product-detail-data.json';
import { configuredEnvironmentFixture } from '../../fixtures/configured-environment.fixture';
import { ProductDetailPage } from '../../pages/product-detail.page';
import { ShoppingCartPage } from '../../pages/shopping-cart.page';

// Attribute value ids are manually verified in product-detail-data.json; the expected combination id
// and its stock are read from the API.
const { productId, variants } = productDetailData;

describe('Product variants', () => {
  beforeEach(() => {
    configuredEnvironmentFixture();
  });

  variants.forEach(({ label, sizeId, colorId }) => {
    it(
      `Selecting size and color (${label}) adds the matching variant of product ${productId} to the cart`,
      { tags: '@regression' },
      () => {
        findCombinationId(productId, [sizeId, colorId]).then((combinationId) => {
          // Precondition: an out-of-stock variant cannot be added to the cart (a data problem, not an app bug).
          getStockQuantity(productId, combinationId).then((quantity) => {
            expect(quantity, `stock of combination ${combinationId} (precondition)`).to.be.greaterThan(0);
          });

          new ProductDetailPage().open(productId).selectSize(sizeId).selectColor(colorId).addToCart();

          new ShoppingCartPage().open().getCombinationIds(productId).should('deep.equal', [combinationId]);
        });
      },
    );
  });
});
