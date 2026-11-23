import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "../../components/PageShell";

export const metadata: Metadata = {
  title: "Thank you | Doxa Naturals",
  robots: { index: false },
};

export default function Success() {
  return (
    <PageShell
      kicker="Payment received"
      title="Thank you for your order"
      intro="Your payment went through. A receipt from Stripe is on its way to your email."
    >
      <h2>What happens next</h2>
      <p>
        I prepare your products and message you on the number you gave. For
        collection, you get the exact time and place. For shipment, you get an
        update when your order is ready and again when it is out for delivery.
      </p>
      <p>
        <Link href="/" className="btn">
          Back to the shop
        </Link>
      </p>
    </PageShell>
  );
}
