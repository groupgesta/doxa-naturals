import { useSyncExternalStore } from "react";
import type { Currency } from "./pricing";

// The visitor's currency, asked once from /api/region (the server reads the
// country from the CDN header). Null until the answer arrives.

const listeners = new Set<() => void>();
let cache: Currency | null = null;
let started = false;

async function load() {
  try {
    const res = await fetch("/api/region", { cache: "no-store" });
    const data = (await res.json()) as { currency?: Currency };
    cache = data.currency === "USD" ? "USD" : "MUR";
  } catch {
    cache = "MUR";
  }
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

export function useCurrency(): Currency | null {
  return useSyncExternalStore(
    subscribe,
    () => cache,
    () => null,
  );
}
