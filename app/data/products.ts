import { formatMoney } from "../lib/pricing";

export type Product = {
  id: string;
  name: string;
  size: string;
  price: number;
  /** Fixed price for customers outside Mauritius. 0 means "convert from Rs". */
  priceUsd: number;
  description: string;
  image: string;
  stock: number;
};

/** Where customers can collect their order. */
export const PICKUPS = ["Curepipe", "Quatre Bornes", "Port Louis"] as const;

export const WHATSAPP_NUMBER = "23054766618";

/** At or below this many units a product is flagged "low stock". */
export const LOW_STOCK = 5;

// Starting catalogue. Stock numbers are placeholders until real counts are entered in the admin.
export const products: Product[] = [
  {
    id: "butter",
    name: "Rosemary Sealing Butter",
    size: "7 oz",
    price: 700,
    priceUsd: 0,
    description:
      "Rich butter to help seal in moisture and keep hair feeling soft.",
    image: "/images/butter.png",
    stock: 24,
  },
  {
    id: "gel",
    name: "Flaxseed Defining Curl Gel",
    size: "300 ml",
    price: 400,
    priceUsd: 0,
    description: "For curl definition, slip and gentle detangling.",
    image: "/images/gel.png",
    stock: 30,
  },
  {
    id: "oil",
    name: "Rosemary & Peppermint Scalp Oil",
    size: "100 ml",
    price: 600,
    priceUsd: 0,
    description: "An oil for scalp care and sealing in moisture.",
    image: "/images/oil.png",
    stock: 18,
  },
  {
    id: "spray",
    name: "Rosemary Scalp Spray",
    size: "100 ml",
    price: 400,
    priceUsd: 0,
    description: "A refreshing addition to your scalp-care routine.",
    image: "/images/spray.png",
    stock: 3,
  },
  {
    id: "shea",
    name: "Unrefined Shea Butter",
    size: "250 ml",
    price: 1600,
    priceUsd: 0,
    description:
      "250 ml · 100% unrefined shea butter to help soften dry skin and seal moisture into hair.",
    image: "/images/shea.png",
    stock: 0,
  },
];

/** Amount in Rs (admin screens and Rs-only places). */
export const money = (n: number) => formatMoney(n, "MUR");
