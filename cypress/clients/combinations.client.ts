import { successBody, webserviceGet } from './webservice';

/** Product combination (variant) as returned by the API; `price` is the price impact without tax in CZK. */
export interface ApiCombination {
  id: number;
  id_product: number | string;
  price: string;
  /** Returned with `display: 'full'`: ids of the attribute values of the variant (e.g. size M, color Black). */
  associations?: {
    product_option_values?: { id: number | string }[];
  };
}

export interface CombinationResponse {
  combination: ApiCombination;
}

/** The API returns an empty array instead of an object when the filter matches nothing. */
export type CombinationsResponse = { combinations: ApiCombination[] } | [];

/** Endpoint `combinations`: price impact and attribute values of product variants. */
export class CombinationsClient {
  private readonly resource: string;

  constructor() {
    this.resource = 'combinations';
  }

  getCombination(combinationId: number) {
    return webserviceGet<CombinationResponse>(`${this.resource}/${combinationId}`);
  }

  /** All combinations of a product, with their attribute values. */
  getProductCombinations(productId: number) {
    return webserviceGet<CombinationsResponse>(this.resource, {
      'filter[id_product]': String(productId),
      display: 'full',
    });
  }
}

/** Combinations from a response of `getProductCombinations`; none when the filter matched nothing. */
export function combinationList(body: CombinationsResponse) {
  return Array.isArray(body) ? [] : body.combinations;
}

/** Attribute value ids of a combination, sorted (e.g. [2, 11] for size M and color Black). */
export function optionValueIds(combination: ApiCombination) {
  return (combination.associations?.product_option_values ?? []).map(({ id }) => Number(id)).sort((a, b) => a - b);
}

/**
 * Id of the product combination with exactly these attribute values (e.g. size and color id);
 * throws an error if the API has no such combination.
 */
export function findCombinationId(productId: number, attributeValueIds: number[]) {
  const resource = `combinations?filter[id_product]=${productId}`;
  const wanted = [...attributeValueIds].sort((a, b) => a - b).join(',');

  return new CombinationsClient().getProductCombinations(productId).then((response) => {
    const combination = combinationList(successBody(response, resource)).find(
      (candidate) => optionValueIds(candidate).join(',') === wanted,
    );
    if (!combination) {
      throw new Error(`Webservice API ${resource} has no combination with attribute values ${wanted}`);
    }
    return Number(combination.id);
  });
}
