import type { Customer } from '../utils/customer';
import { CustomerFormComponent } from './customer-form.component';
import { HomePage } from './home.page';

export class RegistrationPage {
  readonly customerForm: CustomerFormComponent;
  private readonly pageBody: string;

  constructor() {
    this.customerForm = new CustomerFormComponent();
    this.pageBody = 'body#registration';
  }

  waitForPage() {
    cy.get(this.pageBody);
    return this;
  }

  clickSave() {
    this.customerForm.clickSave();
    return new HomePage().waitForPage();
  }

  register(customer: Customer) {
    this.customerForm.fill(customer);
    return this.clickSave();
  }
}
