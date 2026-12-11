import { successBody, webserviceGet } from './webservice';

/** Stock of a product variant as returned by the API (`id_product_attribute` 0 = the product as a whole). */
export interface ApiStockAvailable {
  id: number;
  id_product: number | string;
  id_product_attribute: number | string;
  quantity: number | string;
}

/** The API returns an empty array instead of an object when the filter matches nothing. */
export type StockAvailablesResponse = { stock_availables: ApiStockAvailable[] } | [];

/** Endpoint `stock_availables`: stock quantity of a product variant. */
export class StockAvailablesClient {
  private readonly resource: string;

  constructor() {
    this.resource = 'stock_availables';
  }

  getStock(productId: number, combinationId: number) {
    return webserviceGet<StockAvailablesResponse>(this.resource, {
      'filter[id_product]': String(productId),
      'filter[id_product_attribute]': String(combinationId),
      display: 'full',
    });
  }
}

/** Stock records from a response of `getStock`; none when the filter matched nothing. */
export function stockList(body: StockAvailablesResponse) {
  return Array.isArray(body) ? [] : body.stock_availables;
}

/** Stock quantity of a product variant; throws an error if the API has no stock record for it. */
export function getStockQuantity(productId: number, combinationId: number) {
  const resource = `stock_availables?filter[id_product]=${productId}&filter[id_product_attribute]=${combinationId}`;

  return new StockAvailablesClient().getStock(productId, combinationId).then((response) => {
    const [stock] = stockList(successBody(response, resource));
    if (!stock) {
      throw new Error(`Webservice API ${resource} has no stock record`);
    }
    return Number(stock.quantity);
  });
}
