import type { Address } from '../utils/address';
import { ShippingMethodPage } from './shipping-method.page';

/** Checkout step 2 "Addresses": the delivery address of a guest (also used for the invoice). */
export class AddressPage {
  private readonly currentStep: string;
  private readonly countrySelect: string;
  private readonly addressInput: string;
  private readonly postalCodeInput: string;
  private readonly cityInput: string;
  private readonly continueButton: string;

  constructor() {
    this.currentStep = '#checkout-addresses-step.-current';
    this.countrySelect = '#checkout-addresses-step #field-id_country';
    this.addressInput = '#checkout-addresses-step #field-address1';
    this.postalCodeInput = '#checkout-addresses-step #field-postcode';
    this.cityInput = '#checkout-addresses-step #field-city';
    this.continueButton = '#checkout-addresses-step button[name="confirm-addresses"]';
    // Changing the country reloads the address form via XHR (its URL depends on the language, the action does not).
    cy.intercept('POST', '**action=addressForm*').as('addressForm');
  }

  waitForPage() {
    cy.get(this.currentStep);
    return this;
  }

  /**
   * Selects the country by its id (option value), independent of the language. A different country makes
   * the shop reload the form, so the method waits for it; otherwise fields typed meanwhile would be replaced.
   */
  selectCountry(countryId: number) {
    const value = String(countryId);
    cy.get(this.countrySelect).then(($select) => {
      if ($select.val() !== value) {
        cy.get(this.countrySelect).select(value);
        cy.wait('@addressForm');
      }
    });
    return this;
  }

  typeAddress(address: string) {
    cy.get(this.addressInput).type(address);
    return this;
  }

  typePostalCode(postalCode: string) {
    cy.get(this.postalCodeInput).type(postalCode);
    return this;
  }

  typeCity(city: string) {
    cy.get(this.cityInput).type(city);
    return this;
  }

  /** The country first: it decides the address format of the form. */
  fillAddress(address: Address) {
    return this.selectCountry(address.countryId)
      .typeAddress(address.address)
      .typePostalCode(address.postalCode)
      .typeCity(address.city);
  }

  clickContinue() {
    cy.get(this.continueButton).click();
    return new ShippingMethodPage().waitForPage();
  }
}
