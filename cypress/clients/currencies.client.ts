import { successBody, webserviceGet } from './webservice';

/** Currency as returned by the API (JSON field types vary between records). */
export interface ApiCurrency {
  id: number;
  iso_code: string;
  conversion_rate: string;
  precision: number | string;
  active: number | string;
}

export interface CurrenciesResponse {
  currencies: ApiCurrency[];
}

/** Currency with normalised numbers; the conversion rate is relative to the default currency (CZK). */
export interface Currency {
  id: number;
  isoCode: string;
  conversionRate: number;
  precision: number;
}

/** Endpoint `currencies`: currency id, ISO code, conversion rate and number of decimals. */
export class CurrenciesClient {
  private readonly resource: string;

  constructor() {
    this.resource = 'currencies';
  }

  getCurrencies() {
    return webserviceGet<CurrenciesResponse>(this.resource, { display: 'full' });
  }

  /** Finds a currency by ISO code (e.g. 'EUR'); throws an error if the API does not return it. */
  getCurrency(isoCode: string) {
    return this.getCurrencies().then((response) => {
      const apiCurrency = successBody(response, this.resource).currencies.find((currency) => currency.iso_code === isoCode);
      if (!apiCurrency) {
        throw new Error(`Webservice API ${this.resource} does not contain currency ${isoCode}`);
      }
      const currency: Currency = {
        id: Number(apiCurrency.id),
        isoCode: apiCurrency.iso_code,
        conversionRate: Number(apiCurrency.conversion_rate),
        precision: Number(apiCurrency.precision),
      };
      return currency;
    });
  }
}
