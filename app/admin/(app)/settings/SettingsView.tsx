"use client";

import { useState, type FormEvent } from "react";
import Spinner from "../../../components/Spinner";
import { deliveryFee, formatMoney } from "../../../lib/pricing";
import { saveSettings, useSettings } from "../../../lib/settings";

export default function SettingsView() {
  const settings = useSettings();
  // Remount the form when the saved values change so the fields follow them.
  const key = `${settings.shippingNormal}|${settings.shippingExpress}|${settings.usdRate}`;
  const [saved, setSaved] = useState(false);
  return <SettingsForm key={key} saved={saved} setSaved={setSaved} />;
}

function SettingsForm({
  saved,
  setSaved,
}: {
  saved: boolean;
  setSaved: (v: boolean) => void;
}) {
  const settings = useSettings();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const shippingNormal = Number(f.get("normal"));
    const shippingExpress = Number(f.get("express"));
    const usdRate = Number(f.get("rate"));
    if (!Number.isFinite(shippingNormal) || shippingNormal < 0)
      return setError("Enter a valid fee for normal shipment.");
    if (!Number.isFinite(shippingExpress) || shippingExpress < 0)
      return setError("Enter a valid fee for express shipment.");
    if (!Number.isFinite(usdRate) || usdRate <= 0)
      return setError("Enter how many Rs make 1 USD.");

    setBusy(true);
    setError("");
    setSaved(false);
    const err = await saveSettings({ shippingNormal, shippingExpress, usdRate });
    setBusy(false);
    if (err) return setError(err);
    setSaved(true);
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <div className="kicker">Shop</div>
          <h1>Delivery &amp; currency</h1>
        </div>
      </div>

      <form className="settings-form" onSubmit={onSubmit} noValidate>
        <div className="row2">
          <label className="field">
            <span>Normal shipment (Rs)</span>
            <input
              name="normal"
              type="number"
              min="0"
              step="1"
              defaultValue={settings.shippingNormal}
              required
            />
          </label>
          <label className="field">
            <span>Express shipment (Rs)</span>
            <input
              name="express"
              type="number"
              min="0"
              step="1"
              defaultValue={settings.shippingExpress}
              required
            />
          </label>
        </div>
        <label className="field">
          <span>Rate: Rs for 1 USD</span>
          <input
            name="rate"
            type="number"
            min="0"
            step="0.01"
            defaultValue={settings.usdRate}
            required
          />
        </label>

        <p className="settings-hint">
          Customers in Mauritius pay these fees in Rs. Everyone else pays the
          same fees converted to USD at this rate: normal shipment is{" "}
          {formatMoney(deliveryFee("normal", "USD", settings), "USD")} and
          express is {formatMoney(deliveryFee("express", "USD", settings), "USD")}
          . Products without a USD price are converted at this rate too.
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {saved && <p className="settings-ok">Saved. The shop uses it now.</p>}

        <div>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? (
              <>
                <Spinner /> Saving
              </>
            ) : (
              "Save changes"
            )}
          </button>
        </div>
      </form>
    </>
  );
}
