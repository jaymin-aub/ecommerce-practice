import type { CartItemDto } from "@shared";

/**
 * Rounds a floating-point number to two decimal places with epsilon adjustment
 * to prevent IEEE 754 precision inaccuracies.
 */
export const roundToTwoDecimals = (value: number): number => {
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

/**
 * Calculates line item total as roundToTwoDecimals(price * quantity).
 */
export const calculateLineItemTotal = (
  price: number,
  quantity: number,
): number => {
  return roundToTwoDecimals(price * quantity);
};

/**
 * Calculates line item tax as roundToTwoDecimals(itemTotal * (taxPercentage / 100)).
 * Falls back to 0% tax if taxPercentage is undefined or negative.
 */
export const calculateLineItemTax = (
  itemTotal: number,
  taxPercentage?: number,
): number => {
  const rate =
    typeof taxPercentage === "number" && taxPercentage > 0 ? taxPercentage : 0;
  return roundToTwoDecimals(itemTotal * (rate / 100));
};

export interface CalculatedCartTotals {
  readonly totalQuantity: number;
  readonly subtotal: number;
  readonly tax: number;
  readonly grandTotal: number;
}

/**
 * Computes consolidated cart totals (totalQuantity, subtotal, tax, grandTotal)
 * across an array of cart items, applying individual category tax rates.
 */
export const calculateCartTotals = (
  items: readonly CartItemDto[],
): CalculatedCartTotals => {
  let totalQuantity = 0;
  let rawSubtotal = 0;
  let rawTax = 0;

  for (const item of items) {
    totalQuantity += item.quantity;
    const lineTotal = calculateLineItemTotal(item.price, item.quantity);
    const lineTax = calculateLineItemTax(lineTotal, item.taxPercentage);

    rawSubtotal += lineTotal;
    rawTax += lineTax;
  }

  const subtotal = roundToTwoDecimals(rawSubtotal);
  const tax = roundToTwoDecimals(rawTax);
  const grandTotal = roundToTwoDecimals(subtotal + tax);

  return {
    totalQuantity,
    subtotal,
    tax,
    grandTotal,
  };
};
