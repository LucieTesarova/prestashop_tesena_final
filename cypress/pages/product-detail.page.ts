import { parsePercent, parsePrice } from '../utils/price';
import { HeaderComponent } from './header.component';
import { ShoppingCartModalComponent } from './shopping-cart-modal.component';

export class ProductDetailPage {
  readonly header: HeaderComponent;
  readonly cartModal: ShoppingCartModalComponent;
  private readonly pageBody: string;
  private readonly productIdInput: string;
  private readonly sizeSelect: string;
  private readonly colorInput: string;
  private readonly currentPrice: string;
  private readonly regularPrice: string;
  private readonly discountPercent: string;
  private readonly quantityInput: string;
  private readonly addToCartButton: string;

  constructor() {
    this.header = new HeaderComponent();
    this.cartModal = new ShoppingCartModalComponent();
    this.pageBody = 'body#product';
    this.productIdInput = '#product_page_product_id';
    // Variant attributes are form fields named by the attribute group id: group[1] = size, group[2] = color.
    this.sizeSelect = '#add-to-cart-or-refresh select[name="group[1]"]';
    this.colorInput = '#add-to-cart-or-refresh input[name="group[2]"]';
    // Temporary selectors: price elements have only semantic classes (listed in README for developers).
    this.currentPrice = 'body#product .product-prices .current-price-value';
    this.regularPrice = 'body#product .product-prices .regular-price';
    this.discountPercent = 'body#product .product-prices .discount-percentage';
    this.quantityInput = '#quantity_wanted';
    this.addToCartButton = '[data-button-action="add-to-cart"]';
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

  /**
   * Selects a size by its attribute value id (e.g. 2 = M), not by the text, which depends on the language.
   * The shop re-renders the variants after the change (AJAX refresh); the `selected` attribute is set only in
   * the re-rendered form, so waiting for it waits until the page is updated.
   */
  selectSize(sizeId: number) {
    cy.get(this.sizeSelect).select(String(sizeId));
    cy.get(`${this.sizeSelect} option[value="${sizeId}"][selected]`);
    return this;
  }

  /**
   * Selects a color by its attribute value id (e.g. 11 = Black). Waits for the re-rendered form like
   * selectSize; an already selected color sends no request and the wait passes at once.
   */
  selectColor(colorId: number) {
    cy.get(`${this.colorInput}[value="${colorId}"]`).check();
    cy.get(`${this.colorInput}[value="${colorId}"][checked]`);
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
    this.cartModal.waitForComponent();
    return this;
  }

  getProductId() {
    return cy
      .get(this.productIdInput)
      .invoke('val')
      .then((value) => Number(value));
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
