export interface PriceCalculation {
  /** Base price without tax in the default currency (CZK), from the API. */
  basePrice: number;
  /** Price impact of the selected combination without tax in CZK, from the API (0 without a combination). */
  combinationImpact: number;
  /** Tax rate in percent, manually verified (`discount-data.json`); not available to the read-only API key. */
  taxRatePercent: number;
  /** Discount in percent, manually verified (`discount-data.json`); 0 gives the regular price. */
  discountPercent: number;
  /** Conversion rate of the currency to CZK, from the API. */
  conversionRate: number;
  /** Number of decimals of the currency, from the API. */
  precision: number;
  /** Number of pieces; the shop rounds the line total, not the unit price (verified in the cart). Default 1. */
  quantity?: number;
}

/**
 * Expected price shown to the customer (tax included), calculated independently of the shop:
 * (base price + combination impact) x (1 + tax) x (1 - discount) x conversion rate x quantity,
 * rounded only at the end.
 */
export function calculateExpectedPrice({ precision, ...calculation }: PriceCalculation) {
  return roundPrice(calculateUnroundedPrice(calculation), precision);
}

/**
 * The same price before rounding. The shop rounds the cart total only once, from the unrounded prices of all
 * lines, while the subtotal is the sum of the rounded lines (e.g. CZK 23.1352 + 14.399 = 37.53 total vs.
 * 23.14 + 14.40 = 37.54 subtotal).
 */
export function calculateUnroundedPrice({
  basePrice,
  combinationImpact,
  taxRatePercent,
  discountPercent,
  conversionRate,
  quantity = 1,
}: Omit<PriceCalculation, 'precision'>) {
  const unitPrice =
    (basePrice + combinationImpact) * (1 + taxRatePercent / 100) * (1 - discountPercent / 100) * conversionRate;
  return unitPrice * quantity;
}

/** Rounds half up to the given number of decimals (toFixed first removes floating point noise such as 1.0049999). */
export function roundPrice(value: number, precision: number) {
  const factor = 10 ** precision;
  return Math.round(Number((value * factor).toFixed(6))) / factor;
}

/**
 * Converts a displayed price in the English format (e.g. 'Kč23.14', '€0.95', '$1,234.50') to a number.
 * The language is set to English by configuredEnvironmentFixture.
 */
export function parsePrice(text: string) {
  return Number(text.replace(/[^\d.]/g, ''));
}

/** Converts a displayed discount (e.g. 'Save 20%', '-20%') to its number of percent. */
export function parsePercent(text: string) {
  return Number(text.replace(/\D/g, ''));
}
