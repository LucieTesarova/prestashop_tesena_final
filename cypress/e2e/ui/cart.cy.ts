import { getPriceInputs } from '../../clients/products.client';
import checkoutData from '../../data/checkout-data.json';
import discountData from '../../data/discount-data.json';
import { configuredEnvironmentFixture } from '../../fixtures/configured-environment.fixture';
import { productInCartFixture } from '../../fixtures/product-in-cart.fixture';
import { ProductDetailPage } from '../../pages/product-detail.page';
import { ShoppingCartPage } from '../../pages/shopping-cart.page';
import { calculateExpectedPrice } from '../../utils/price';

const { currency } = checkoutData;
const { modalProduct, removedProductId, remainingProductId } = checkoutData.cart;

/** Discount of a cart product, manually verified in discount-data.json (not available to the read-only API key). */
function discountPercentOf(productId: number) {
  const product = discountData.products.find((candidate) => candidate.productId === productId);
  if (!product) {
    throw new Error(`discount-data.json does not contain product ${productId} used in checkout-data.json`);
  }
  return product.discountPercent;
}

/** Expected price of a quantity of the product (tax included, after discount), rounded like the shop rounds a line. */
function expectedPrice(productId: number, quantity: number) {
  return getPriceInputs(productId, currency).then((inputs) =>
    calculateExpectedPrice({
      basePrice: inputs.basePrice,
      combinationImpact: inputs.combinationImpact,
      conversionRate: inputs.conversionRate,
      precision: inputs.precision,
      taxRatePercent: discountData.taxRatePercent,
      discountPercent: discountPercentOf(productId),
      quantity,
    }),
  );
}

describe('Shopping cart', () => {
  beforeEach(() => {
    configuredEnvironmentFixture({ currency });
  });

  it(
    'Adding a product to the cart shows its price, quantity and the cart subtotal in the cart modal',
    { tags: '@regression' },
    () => {
      const { productId, quantity } = modalProduct;

      expectedPrice(productId, 1).then((unitPrice) => {
        expectedPrice(productId, quantity).then((lineTotal) => {
          const { cartModal } = new ProductDetailPage().open(productId).setQuantity(quantity).addToCart();

          cartModal.getProductPrice().should('equal', unitPrice);
          cartModal.getQuantity().should('equal', quantity);
          cartModal.getCartItemCount().should('equal', quantity);
          cartModal.getSubtotal().should('equal', lineTotal);
        });
      });
    },
  );

  it('Removing a product from the cart leaves only the other product and its subtotal', { tags: '@regression' }, () => {
    // Two products: an empty cart has no lines to read (only a text message).
    productInCartFixture({ productId: removedProductId, quantity: 1 });
    productInCartFixture({ productId: remainingProductId, quantity: 1 });

    expectedPrice(remainingProductId, 1).then((remainingSubtotal) => {
      new ShoppingCartPage().open().removeProduct(removedProductId);

      // Read from the reopened cart: the state saved by the shop, not the page updated by JavaScript.
      const cartPage = new ShoppingCartPage().open();
      cartPage.getProductIds().should('deep.equal', [remainingProductId]);
      cartPage.getSubtotal().should('equal', remainingSubtotal);
    });
  });
});
