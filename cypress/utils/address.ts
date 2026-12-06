/** Delivery address of a guest in the checkout; the country is selected by its id (language independent). */
export interface Address {
  countryId: number;
  address: string;
  postalCode: string;
  city: string;
}
