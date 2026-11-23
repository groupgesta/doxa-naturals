import { useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, type Settings } from "./pricing";
import { getSupabase } from "./supabase";

// Delivery fees and the Rs to USD rate (table: settings, one row). Public to
// read so the shop can show them; only admins can change them.

type Row = {
  shipping_normal: number;
  shipping_express: number;
  usd_rate: number;
};

const listeners = new Set<() => void>();
let cache: Settings = DEFAULT_SETTINGS;
let started = false;

async function load() {
  const sb = getSupabase();
  if (!sb) return;
  const { data, error } = await sb
    .from("settings")
    .select("shipping_normal,shipping_express,usd_rate")
    .eq("id", 1)
    .maybeSingle();
  if (error || !data) return;
  const r = data as Row;
  cache = {
    shippingNormal: Number(r.shipping_normal),
    shippingExpress: Number(r.shipping_express),
    usdRate: Number(r.usd_rate),
  };
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!started) {
    started = true;
    void load();
  }
  return () => {
    listeners.delete(cb);
  };
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    subscribe,
    () => cache,
    () => DEFAULT_SETTINGS,
  );
}

/** Admin only. Resolves to an error message, or null on success. */
export async function saveSettings(s: Settings): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not connected.";
  const { error } = await sb.from("settings").upsert({
    id: 1,
    shipping_normal: s.shippingNormal,
    shipping_express: s.shippingExpress,
    usd_rate: s.usdRate,
  });
  if (error) return error.message;
  await load();
  return null;
}
