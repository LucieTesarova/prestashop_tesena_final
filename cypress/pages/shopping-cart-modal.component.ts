import { parsePrice } from '../utils/price';

/**
 * Confirmation modal shown after adding a product to the cart. Only numbers are read from it: the product title,
 * size and color are texts in the app language, and the shipping is shown as a text ('Free') until the address
 * is known.
 */
export class ShoppingCartModalComponent {
  private readonly modal: string;
  private readonly productPrice: string;
  private readonly quantity: string;
  private readonly cartItemCount: string;
  private readonly subtotal: string;

  constructor() {
    this.modal = '#blockcart-modal';
    // Temporary selectors: the values have only semantic classes (listed in README for developers).
    this.productPrice = '#blockcart-modal .product-price';
    this.quantity = '#blockcart-modal .product-quantity strong';
    this.cartItemCount = '#blockcart-modal .cart-products-count';
    this.subtotal = '#blockcart-modal .subtotal.value';
  }

  waitForComponent() {
    cy.get(this.modal);
    return this;
  }

  /** Unit price (tax included, after discount) of the added product. */
  getProductPrice() {
    return this.getPrice(this.productPrice);
  }

  /** Quantity of the added product in the cart. */
  getQuantity() {
    return cy
      .get(this.quantity)
      .invoke('text')
      .then((text) => Number(text.trim()));
  }

  /** Number of pieces in the whole cart, the only number in its sentence (e.g. 'There are 2 items in your cart.'). */
  getCartItemCount() {
    return cy
      .get(this.cartItemCount)
      .invoke('text')
      .then((text) => Number(text.replace(/\D/g, '')));
  }

  /** Subtotal of the products in the cart (without shipping). */
  getSubtotal() {
    return this.getPrice(this.subtotal);
  }

  private getPrice(selector: string) {
    return cy
      .get(selector)
      .invoke('text')
      .then((text) => parsePrice(text));
  }
}
