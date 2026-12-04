import type { Customer } from '../utils/customer';

/** Customer form shared by the registration and identity pages. */
export class CustomerFormComponent {
  private readonly firstNameInput: string;
  private readonly lastNameInput: string;
  private readonly emailInput: string;
  private readonly passwordInput: string;
  private readonly termsAndConditionsCheckbox: string;
  private readonly dataPrivacyCheckbox: string;
  private readonly saveButton: string;

  constructor() {
    this.firstNameInput = '#customer-form #field-firstname';
    this.lastNameInput = '#customer-form #field-lastname';
    this.emailInput = '#customer-form #field-email';
    this.passwordInput = '#customer-form #field-password';
    // "I agree to the terms and conditions and the privacy policy"
    this.termsAndConditionsCheckbox = '#customer-form input[name="psgdpr"]';
    // "Customer data privacy"
    this.dataPrivacyCheckbox = '#customer-form input[name="customer_privacy"]';
    this.saveButton = '#customer-form [data-link-action="save-customer"]';
  }

  typeFirstName(firstName: string) {
    cy.get(this.firstNameInput).type(firstName);
    return this;
  }

  typeLastName(lastName: string) {
    cy.get(this.lastNameInput).type(lastName);
    return this;
  }

  typeEmail(email: string) {
    cy.get(this.emailInput).type(email);
    return this;
  }

  typePassword(password: string) {
    cy.get(this.passwordInput).type(password, { log: false });
    return this;
  }

  acceptTermsAndConditions() {
    cy.get(this.termsAndConditionsCheckbox).check();
    return this;
  }

  acceptDataPrivacy() {
    cy.get(this.dataPrivacyCheckbox).check();
    return this;
  }

  fill(customer: Customer) {
    return this.typeFirstName(customer.firstName)
      .typeLastName(customer.lastName)
      .typeEmail(customer.email)
      .typePassword(customer.password)
      .acceptDataPrivacy()
      .acceptTermsAndConditions();
  }

  clickSave() {
    cy.get(this.saveButton).click();
    return this;
  }

  getFirstName() {
    return this.getFieldValue(this.firstNameInput);
  }

  getLastName() {
    return this.getFieldValue(this.lastNameInput);
  }

  getEmail() {
    return this.getFieldValue(this.emailInput);
  }

  // Not logged: the e-mail of the dedicated account is a secret.
  private getFieldValue(selector: string) {
    return cy
      .get(selector, { log: false })
      .invoke({ log: false }, 'val')
      .then((value) => String(value ?? ''));
  }
}
