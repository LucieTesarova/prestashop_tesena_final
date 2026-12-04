import { HeaderComponent } from './header.component';

export class HomePage {
  readonly header: HeaderComponent;
  private readonly pageBody: string;

  constructor() {
    this.header = new HeaderComponent();
    this.pageBody = 'body#index';
  }

  open() {
    cy.visit('/');
    return this.waitForPage();
  }

  waitForPage() {
    cy.get(this.pageBody);
    return this;
  }
}
