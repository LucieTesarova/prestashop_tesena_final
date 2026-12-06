import { parsePrice } from '../utils/price';
import { HeaderComponent } from './header.component';

/**
 * Shopping cart page. A cart line is found by product id (`data-id-product`), not by the product title,
 * because the title is a text that may differ by language.
 */
export class ShoppingCartPage {
  readonly header: HeaderComponent;
  private readonly pageBody: string;
  private readonly cartItem: string;
  private readonly itemPrice: string;
  private readonly itemTotal: string;
  private readonly itemQuantityInput: string;
  private readonly subtotal: string;

  constructor() {
    this.header = new HeaderComponent();
    this.pageBody = 'body#cart';
    // Temporary selectors: cart lines and prices have only semantic classes (listed in README for developers).
    this.cartItem = 'body#cart .cart-items .cart-item';
    this.itemPrice = '.current-price .price';
    this.itemTotal = '.product-line-actions .product-price';
    this.itemQuantityInput = '.js-cart-line-product-quantity';
    this.subtotal = '#cart-subtotal-products .value';
  }

  open() {
    // Language-independent URL.
    cy.visit('/index.php?controller=cart&action=show');
    return this.waitForPage();
  }

  waitForPage() {
    cy.get(this.pageBody);
    return this;
  }

  /** Unit price (tax included, after discount) of the product's line. */
  getItemPrice(productId: number) {
    return this.getPrice(`${this.cartLine(productId)} ${this.itemPrice}`);
  }

  /** Total of the product's line (unit price x quantity). */
  getItemTotal(productId: number) {
    return this.getPrice(`${this.cartLine(productId)} ${this.itemTotal}`);
  }

  getQuantity(productId: number) {
    return cy
      .get(`${this.cartLine(productId)} ${this.itemQuantityInput}`)
      .invoke('val')
      .then((value) => Number(value));
  }

  /** Subtotal of the products (without shipping). */
  getSubtotal() {
    return this.getPrice(this.subtotal);
  }

  private cartLine(productId: number) {
    return `${this.cartItem}:has([data-id-product="${productId}"])`;
  }

  private getPrice(selector: string) {
    return cy
      .get(selector)
      .invoke('text')
      .then((text) => parsePrice(text));
  }
}
