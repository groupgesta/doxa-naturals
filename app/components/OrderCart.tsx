"use client";

import { useRef, useState, type FormEvent } from "react";
import { PICKUPS } from "../lib/orders";
import { DELIVERY_LABEL, type DeliveryMethod } from "../lib/pricing";
import { useCart } from "./CartProvider";
import Spinner from "./Spinner";

export default function OrderCart() {
  const { lines, total, currency, unit, fmt, fee, remove, checkout } =
    useCart();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<DeliveryMethod>("pickup");
  // Collection only exists in Mauritius.
  const method: DeliveryMethod =
    currency === "USD" && picked === "pickup" ? "normal" : picked;
  const shipping = fee(method);
  const payTotal = total + shipping;
  const formRef = useRef<HTMLFormElement>(null);

  function openForm() {
    setOpen(true);
    // Wait for the form to render, then bring it into view.
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      formRef.current
        ?.querySelector<HTMLInputElement>("input")
        ?.focus({ preventScroll: true });
    });
  }

  async function pay(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const err = await checkout({
      name: String(f.get("name") ?? ""),
      phone: String(f.get("phone") ?? ""),
      email: String(f.get("email") ?? ""),
      method,
      pickup: String(f.get("pickup") ?? ""),
      address: String(f.get("address") ?? ""),
    });
    // On success the browser is already heading to Stripe: keep the loader.
    if (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <div className="cart">
      <h3>Your little bag ✳</h3>
      <div>
        {lines.length ? (
          lines.map(({ product: p, qty }) => (
            <div className="cart-item" key={p.id}>
              <span>
                {p.name}
                <br />
                <small>
                  {fmt(unit(p))} × {qty}
                </small>
              </span>
              <button onClick={() => remove(p.id)} disabled={busy}>
                Remove −
              </button>
            </div>
          ))
        ) : (
          <p className="empty">
            Your bag is empty. Find something lovely in the collection.
          </p>
        )}
      </div>
      <div className="total">
        <span>Subtotal</span>
        <span>{fmt(total)}</span>
      </div>
      {open && lines.length > 0 && method !== "pickup" && (
        <div className="total">
          <span>{DELIVERY_LABEL[method]}</span>
          <span>{fmt(shipping)}</span>
        </div>
      )}

      {!open || !lines.length ? (
        <button className="btn" disabled={!lines.length} onClick={openForm}>
          Checkout
        </button>
      ) : (
        <form className="cart-form" onSubmit={pay} ref={formRef}>
          <h4 className="cart-form-title">
            Your details
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={busy}
            >
              Back
            </button>
          </h4>
          <label className="wide">
            Full name
            <input
              name="name"
              autoComplete="name"
              placeholder="Your name"
              required
              maxLength={120}
            />
          </label>
          <label>
            Phone
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="5xxx xxxx"
              required
              maxLength={40}
            />
          </label>
          <label>
            Email (optional)
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@email.com"

              maxLength={160}
            />
          </label>
          <label className="wide">
            Delivery
            <select
              name="method"
              value={method}
              onChange={(e) => setPicked(e.target.value as DeliveryMethod)}
            >
              {currency !== "USD" && (
                <option value="pickup">Collection (free)</option>
              )}
              <option value="normal">
                Normal shipment ({fmt(fee("normal"))})
              </option>
              <option value="express">
                Express shipment ({fmt(fee("express"))})
              </option>
            </select>
          </label>
          {method === "pickup" ? (
            <label className="wide">
              Collection point
              <select name="pickup" required defaultValue="">
                <option value="" disabled>
                  Choose one
                </option>
                {PICKUPS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="wide">
              Shipping address
              <textarea
                name="address"
                autoComplete="street-address"
                placeholder="Street, city, postcode, country"
                required
                minLength={8}
                maxLength={300}
                rows={3}
              />
            </label>
          )}
          {error && (
            <p className="cart-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? <Spinner /> : `Pay ${fmt(payTotal)} by card`}
          </button>
        </form>
      )}
      <p className="cart-note">
        Secure card payment by Stripe.{" "}
        {currency === "USD"
          ? "We ship to your address."
          : "Collect in person or have it shipped."}
      </p>
      <p className="cart-note">
        Shipment: normal {fmt(fee("normal"))}, express {fmt(fee("express"))}.
      </p>
    </div>
  );
}
