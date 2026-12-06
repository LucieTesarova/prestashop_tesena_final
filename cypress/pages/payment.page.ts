import { parsePrice } from '../utils/price';

/**
 * Checkout step 4 "Payment". The order cannot be completed (the shop has no payment method), so the page offers
 * only the prices of the cart summary; the missing payment method is deliberately not read.
 * The prices are read here, after the page was loaded with the confirmed carrier, so the summary is not stale.
 */
export class PaymentPage {
  private readonly currentStep: string;
  private readonly shippingPrice: string;
  private readonly totalPrice: string;

  constructor() {
    this.currentStep = '#checkout-payment-step.-current';
    // Temporary selectors: summary values have only semantic classes (listed in README for developers).
    this.shippingPrice = '#js-checkout-summary #cart-subtotal-shipping span.value';
    this.totalPrice = '#js-checkout-summary .cart-summary-totals .cart-total .value';
  }

  waitForPage() {
    cy.get(this.currentStep);
    return this;
  }

  /** Shipping price (tax included) of the selected carrier in the cart summary. */
  getShippingPrice() {
    return this.getPrice(this.shippingPrice);
  }

  /** Total of the cart (tax included): products and shipping. */
  getTotalPrice() {
    return this.getPrice(this.totalPrice);
  }

  private getPrice(selector: string) {
    return cy
      .get(selector)
      .invoke('text')
      .then((text) => parsePrice(text));
  }
}
