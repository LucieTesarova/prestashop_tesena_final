import { PaymentPage } from './payment.page';

/** Checkout step 3 "Shipping method": a carrier is selected by its id (from the API `carriers`). */
export class ShippingMethodPage {
  private readonly currentStep: string;
  private readonly deliveryForm: string;
  private readonly continueButton: string;

  constructor() {
    this.currentStep = '#checkout-delivery-step.-current';
    this.deliveryForm = '#js-delivery';
    this.continueButton = '#js-delivery button[name="confirmDeliveryOption"]';
    // Changing the carrier saves it via XHR (the form's data-url-update; its URL depends on the language, the action does not).
    cy.intercept('POST', '**action=selectDeliveryOption*').as('selectDeliveryOption');
  }

  waitForPage() {
    cy.get(this.currentStep);
    return this;
  }

  /**
   * Selects the carrier and, if it changed, waits until the shop has saved it; continuing earlier would race
   * with the XHR and leave the shipping step incomplete.
   */
  selectShippingMethod(carrierId: number) {
    const carrierOption = `${this.deliveryForm} #delivery_option_${carrierId}`;
    cy.get(carrierOption).then(($option) => {
      if (!$option.is(':checked')) {
        cy.get(carrierOption).check();
        cy.wait('@selectDeliveryOption');
      }
    });
    return this;
  }

  clickContinue() {
    cy.get(this.continueButton).click();
    return new PaymentPage().waitForPage();
  }
}
