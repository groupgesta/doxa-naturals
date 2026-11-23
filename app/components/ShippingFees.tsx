"use client";

import { deliveryFee, formatMoney } from "../lib/pricing";
import { useCurrency } from "../lib/region-client";
import { useSettings } from "../lib/settings";

/** "normal Rs 450 and express Rs 1500", in the visitor's currency. */
export default function ShippingFees() {
  const currency = useCurrency();
  const settings = useSettings();
  if (!currency) return <span>…</span>;
  const f = (m: "normal" | "express") =>
    formatMoney(deliveryFee(m, currency, settings), currency);
  return (
    <span>
      normal {f("normal")} and express {f("express")}
    </span>
  );
}
