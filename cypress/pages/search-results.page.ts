import { HeaderComponent } from './header.component';
import { ProductDetailPage } from './product-detail.page';

/**
 * Search results page. A result is found by product id (`data-id-product`), not by the product title,
 * because the title is a text that may differ by language.
 */
export class SearchResultsPage {
  readonly header: HeaderComponent;
  private readonly pageBody: string;
  private readonly productMiniature: string;
  private readonly productLink: string;

  constructor() {
    this.header = new HeaderComponent();
    this.pageBody = 'body#search';
    // Temporary selectors: a result and its link have only semantic classes (listed in README for developers).
    this.productMiniature = 'body#search #js-product-list .js-product-miniature';
    this.productLink = '.product-title a';
  }

  waitForPage() {
    cy.get(this.pageBody);
    return this;
  }

  /** Ids of the products shown in the results (current page of the results). */
  getProductIds() {
    return cy
      .get(`${this.productMiniature}[data-id-product]`)
      .then(($results) => Cypress._.map($results, (result) => Number(result.getAttribute('data-id-product'))));
  }

  clickProduct(productId: number) {
    cy.get(`${this.productMiniature}[data-id-product="${productId}"] ${this.productLink}`).click();
    return new ProductDetailPage().waitForPage();
  }
}
