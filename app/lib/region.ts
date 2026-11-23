import "server-only";

/**
 * Country of a visitor, read from the header the hosting CDN adds from the IP
 * address. Set DEV_COUNTRY (for example "FR") to test the USD shop locally.
 */
export function countryFromHeaders(h: Headers): string {
  const raw =
    process.env.DEV_COUNTRY ??
    h.get("x-vercel-ip-country") ??
    h.get("cf-ipcountry") ??
    "";
  const c = raw.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : "";
}
