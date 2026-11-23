import { currencyFor } from "../../lib/pricing";
import { countryFromHeaders } from "../../lib/region";

/** Tells the shop which currency to show this visitor. */
export async function GET(req: Request) {
  const country = countryFromHeaders(req.headers);
  return Response.json(
    { country, currency: currencyFor(country) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
