// Currency and delivery rules shared by the shop, the admin and the server.
// Visitors in Mauritius pay in Rs, everyone else in USD.

export type Currency = "MUR" | "USD";
export type DeliveryMethod = "pickup" | "normal" | "express";

export type Settings = {
  /** Delivery fees, always entered in Rs. */
  shippingNormal: number;
  shippingExpress: number;
  /** Rs for 1 USD. */
  usdRate: number;
};

export const DEFAULT_SETTINGS: Settings = {
  shippingNormal: 450,
  shippingExpress: 1500,
  usdRate: 46,
};

export const DELIVERY_LABEL: Record<DeliveryMethod, string> = {
  pickup: "Collection",
  normal: "Normal shipment",
  express: "Express shipment",
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Unknown country (local dev, no CDN header) is treated as Mauritius. */
export const currencyFor = (country?: string | null): Currency =>
  !country || country.toUpperCase() === "MU" ? "MUR" : "USD";

/** Price of one unit. Falls back to the converted Rs price if no USD price is set. */
export function unitPrice(
  p: { price: number; priceUsd: number },
  currency: Currency,
  rate: number,
): number {
  if (currency === "MUR") return p.price;
  return p.priceUsd > 0 ? p.priceUsd : round2(p.price / rate);
}

/** Delivery fee in the customer's currency. Collection is free. */
export function deliveryFee(
  method: DeliveryMethod,
  currency: Currency,
  s: Settings,
): number {
  if (method === "pickup") return 0;
  const mur = method === "express" ? s.shippingExpress : s.shippingNormal;
  return currency === "MUR" ? mur : round2(mur / s.usdRate);
}

export function formatMoney(n: number, currency: Currency): string {
  return currency === "USD"
    ? "$" +
        n.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
    : "Rs " + n.toLocaleString("en-MU");
}

/** An order amount converted to Rs, for dashboard totals across currencies. */
export const toMur = (n: number, currency: Currency, rate: number) =>
  currency === "USD" ? n * rate : n;
