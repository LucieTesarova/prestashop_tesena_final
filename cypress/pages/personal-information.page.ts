import type { Customer } from '../utils/customer';
import { AddressPage } from './address.page';
import { CustomerFormComponent } from './customer-form.component';

/** Checkout step 1 "Personal information": a guest fills in the customer form without a password. */
export class PersonalInformationPage {
  readonly customerForm: CustomerFormComponent;
  private readonly currentStep: string;
  private readonly continueButton: string;

  constructor() {
    this.customerForm = new CustomerFormComponent();
    this.currentStep = '#checkout-personal-information-step.-current';
    this.continueButton = '#customer-form [data-link-action="register-new-customer"]';
  }

  waitForPage() {
    cy.get(this.currentStep);
    return this;
  }

  /** Name, e-mail and the required consents; no password, so the customer stays a guest. */
  fillPersonalData(customer: Customer) {
    this.customerForm
      .typeFirstName(customer.firstName)
      .typeLastName(customer.lastName)
      .typeEmail(customer.email)
      .acceptDataPrivacy()
      .acceptTermsAndConditions();
    return this;
  }

  clickContinue() {
    cy.get(this.continueButton).click();
    return new AddressPage().waitForPage();
  }
}
