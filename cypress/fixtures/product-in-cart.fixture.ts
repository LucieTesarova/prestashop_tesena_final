import { ProductDetailPage } from '../pages/product-detail.page';

export interface ProductInCartOptions {
  productId: number;
  quantity?: number;
}

/** Adds a product (its default combination) to the cart of the current visitor. */
export function productInCartFixture({ productId, quantity = 1 }: ProductInCartOptions) {
  new ProductDetailPage().open(productId).setQuantity(quantity).addToCart();
}
