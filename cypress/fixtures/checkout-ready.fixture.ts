import { configuredEnvironmentFixture } from './configured-environment.fixture';
import { productInCartFixture } from './product-in-cart.fixture';

export interface CheckoutReadyOptions {
  productId: number;
  quantity?: number;
  /** ISO code of the currency (e.g. 'CZK'); without it the shop's default currency is kept. */
  currency?: string;
}

/**
 * A guest (not signed in) with a product in the cart, in the test language (and currency).
 * Personal data and the address are filled in by the test.
 */
export function checkoutReadyFixture({ productId, quantity = 1, currency }: CheckoutReadyOptions) {
  configuredEnvironmentFixture({ currency });
  productInCartFixture({ productId, quantity });
}
