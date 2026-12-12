import { configuredEnvironmentFixture } from './configured-environment.fixture';
import { productInCartFixture } from './product-in-cart.fixture';

export interface CartProduct {
  productId: number;
  quantity: number;
}

export interface CheckoutReadyOptions {
  products: CartProduct[];
  /** ISO code of the currency (e.g. 'CZK'); without it the shop's default currency is kept. */
  currency?: string;
}

/**
 * A guest (not signed in) with products in the cart, in the test language (and currency).
 * Personal data and the address are filled in by the test.
 */
export function checkoutReadyFixture({ products, currency }: CheckoutReadyOptions) {
  configuredEnvironmentFixture({ currency });
  products.forEach(({ productId, quantity }) => {
    productInCartFixture({ productId, quantity });
  });
}
