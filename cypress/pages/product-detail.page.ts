import { parsePercent, parsePrice } from '../utils/price';
import { HeaderComponent } from './header.component';

export class ProductDetailPage {
  readonly header: HeaderComponent;
  private readonly pageBody: string;
  private readonly currentPrice: string;
  private readonly regularPrice: string;
  private readonly discountPercent: string;
  private readonly quantityInput: string;
  private readonly addToCartButton: string;
  private readonly cartModal: string;

  constructor() {
    this.header = new HeaderComponent();
    this.pageBody = 'body#product';
    // Temporary selectors: price elements have only semantic classes (listed in README for developers).
    this.currentPrice = 'body#product .product-prices .current-price-value';
    this.regularPrice = 'body#product .product-prices .regular-price';
    this.discountPercent = 'body#product .product-prices .discount-percentage';
    this.quantityInput = '#quantity_wanted';
    this.addToCartButton = '[data-button-action="add-to-cart"]';
    this.cartModal = '#blockcart-modal';
  }

  open(productId: number) {
    // Language-independent URL; PrestaShop redirects it to the friendly URL of the current language.
    cy.visit(`/index.php?controller=product&id_product=${productId}`);
    return this.waitForPage();
  }

  waitForPage() {
    cy.get(this.pageBody);
    return this;
  }

  setQuantity(quantity: number) {
    cy.get(this.quantityInput).clear();
    cy.get(this.quantityInput).type(String(quantity));
    return this;
  }

  /** Adds the product to the cart and waits for the confirmation modal; the customer stays on the product page. */
  addToCart() {
    cy.get(this.addToCartButton).click();
    cy.get(this.cartModal);
    return this;
  }

  /** Current price (tax included, after discount) from the `content` attribute, independent of the price format. */
  getPrice() {
    return cy
      .get(this.currentPrice)
      .invoke('attr', 'content')
      .then((content) => Number(content));
  }

  /** Price before discount; shown only for a discounted product. */
  getRegularPrice() {
    return cy
      .get(this.regularPrice)
      .invoke('text')
      .then((text) => parsePrice(text));
  }

  /** Discount in percent (e.g. 20 for 'Save 20%'); shown only for a discounted product. */
  getDiscountPercent() {
    return cy
      .get(this.discountPercent)
      .invoke('text')
      .then((text) => parsePercent(text));
  }
}
