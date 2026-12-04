import { CustomerFormComponent } from './customer-form.component';

/** "Your personal information" page of a signed-in customer. */
export class IdentityPage {
  readonly customerForm: CustomerFormComponent;
  private readonly pageBody: string;

  constructor() {
    this.customerForm = new CustomerFormComponent();
    this.pageBody = 'body#identity';
  }

  open() {
    // Language-independent URL; PrestaShop redirects it to the friendly URL of the current language.
    cy.visit('/index.php?controller=identity');
    return this.waitForPage();
  }

  waitForPage() {
    cy.get(this.pageBody);
    return this;
  }
}
