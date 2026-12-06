import { webserviceGet } from './webservice';

/** Product combination (variant) as returned by the API; `price` is the price impact without tax in CZK. */
export interface ApiCombination {
  id: number;
  id_product: number | string;
  price: string;
}

export interface CombinationResponse {
  combination: ApiCombination;
}

/** Endpoint `combinations`: price impact of a product variant. */
export class CombinationsClient {
  private readonly resource: string;

  constructor() {
    this.resource = 'combinations';
  }

  getCombination(combinationId: number) {
    return webserviceGet<CombinationResponse>(`${this.resource}/${combinationId}`);
  }
}
