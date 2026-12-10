import { parsePrice } from '../utils/price';
import { HeaderComponent } from './header.component';
import { PersonalInformationPage } from './personal-information.page';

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
  private readonly proceedToCheckoutButton: string;

  constructor() {
    this.header = new HeaderComponent();
    this.pageBody = 'body#cart';
    // Temporary selectors: cart lines and prices have only semantic classes (listed in README for developers).
    this.cartItem = 'body#cart .cart-items .cart-item';
    this.itemPrice = '.current-price .price';
    this.itemTotal = '.product-line-actions .product-price';
    this.itemQuantityInput = '.js-cart-line-product-quantity';
    this.subtotal = '#cart-subtotal-products .value';
    // Temporary selector: the link has only semantic classes and a language-dependent URL (listed in README).
    this.proceedToCheckoutButton = 'body#cart .cart-detailed-actions a.btn-primary';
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

  /**
   * Combination (variant) ids of the product's cart lines, e.g. [4] for one line with size M and color Black.
   * Read from the line's remove link, the only element carrying both `data-id-product` and `data-id-product-attribute`.
   */
  getCombinationIds(productId: number) {
    return cy
      .get(`${this.cartItem} [data-id-product="${productId}"][data-id-product-attribute]`)
      .then(($links) => Cypress._.map($links, (link) => Number(link.getAttribute('data-id-product-attribute'))));
  }

  /** Subtotal of the products (without shipping). */
  getSubtotal() {
    return this.getPrice(this.subtotal);
  }

  clickProceedToCheckout() {
    cy.get(this.proceedToCheckoutButton).click();
    return new PersonalInformationPage().waitForPage();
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
