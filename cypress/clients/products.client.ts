import { CombinationsClient } from './combinations.client';
import { CurrenciesClient } from './currencies.client';
import { successBody, webserviceGet } from './webservice';

/** Product as returned by the API; `price` is the base price without tax in the default currency (CZK). */
export interface ApiProduct {
  id: number;
  price: string;
  /** Missing for a product without combinations (`product_type` 'standard'). */
  id_default_combination?: number | string;
}

/** Id of the product's default combination; 0 for a product without combinations. */
export function defaultCombinationId(product: ApiProduct) {
  return Number(product.id_default_combination ?? 0);
}

export interface ProductResponse {
  product: ApiProduct;
}

/** Inputs of the price calculation read from the API (discount and tax rate are not available to the read-only key). */
export interface PriceInputs {
  basePrice: number;
  combinationImpact: number;
  currencyId: number;
  conversionRate: number;
  precision: number;
}

/** Endpoint `products`: base price and default combination of a product. */
export class ProductsClient {
  private readonly resource: string;

  constructor() {
    this.resource = 'products';
  }

  getProduct(productId: number) {
    return webserviceGet<ProductResponse>(`${this.resource}/${productId}`);
  }
}

/**
 * Reads the price inputs of a product (its default combination) in a currency: base price, price impact of
 * the default combination (0 for a product without combinations), currency id, conversion rate and precision.
 */
export function getPriceInputs(productId: number, isoCode: string) {
  return new ProductsClient().getProduct(productId).then((productResponse) => {
    const product = successBody(productResponse, `products/${productId}`).product;

    return getCombinationImpact(defaultCombinationId(product)).then((combinationImpact) =>
      new CurrenciesClient().getCurrency(isoCode).then((currency) => {
        const inputs: PriceInputs = {
          basePrice: Number(product.price),
          combinationImpact,
          currencyId: currency.id,
          conversionRate: currency.conversionRate,
          precision: currency.precision,
        };
        return inputs;
      }),
    );
  });
}

/** Price impact of a combination; a product without combinations has id 0 and no impact. */
function getCombinationImpact(combinationId: number) {
  if (combinationId === 0) {
    return cy.wrap(0, { log: false });
  }
  return new CombinationsClient()
    .getCombination(combinationId)
    .then((response) => Number(successBody(response, `combinations/${combinationId}`).combination.price));
}
