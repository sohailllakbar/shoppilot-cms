import type { ShopKit } from "./types.js";

/** The prices of the kits are in Pakistani rupees. `rate` is what such a product costs there, not the rate of a bank. */
export type Place = { country: string; currency: string; symbol: string; timezone: string; rate: number; /** Prices end on a multiple of this. */ step: number; deliveryFee: number; freeDeliveryFrom: number };

const dollars = { rate: 0.01, step: 1, deliveryFee: 6, freeDeliveryFrom: 75 };
const euros = { currency: "EUR", symbol: "€", rate: 0.009, step: 1, deliveryFee: 5, freeDeliveryFrom: 60 };
const gulf = { rate: 0.035, step: 5, deliveryFee: 15, freeDeliveryFrom: 200 };

export const places: Place[] = [
  { country: "Pakistan", currency: "PKR", symbol: "Rs", timezone: "Asia/Karachi", rate: 1, step: 1, deliveryFee: 200, freeDeliveryFrom: 5000 },
  { country: "India", currency: "INR", symbol: "₹", timezone: "Asia/Kolkata", rate: 0.4, step: 50, deliveryFee: 60, freeDeliveryFrom: 1500 },
  { country: "Bangladesh", currency: "BDT", symbol: "৳", timezone: "Asia/Dhaka", rate: 0.5, step: 50, deliveryFee: 80, freeDeliveryFrom: 2500 },
  { country: "United Arab Emirates", currency: "AED", symbol: "AED", timezone: "Asia/Dubai", ...gulf },
  { country: "Saudi Arabia", currency: "SAR", symbol: "SAR", timezone: "Asia/Riyadh", ...gulf },
  { country: "Qatar", currency: "QAR", symbol: "QAR", timezone: "Asia/Qatar", ...gulf },
  { country: "Turkey", currency: "TRY", symbol: "₺", timezone: "Europe/Istanbul", rate: 0.35, step: 50, deliveryFee: 90, freeDeliveryFrom: 1500 },
  { country: "Malaysia", currency: "MYR", symbol: "RM", timezone: "Asia/Kuala_Lumpur", rate: 0.03, step: 1, deliveryFee: 8, freeDeliveryFrom: 150 },
  { country: "Singapore", currency: "SGD", symbol: "S$", timezone: "Asia/Singapore", ...dollars },
  { country: "United Kingdom", currency: "GBP", symbol: "£", timezone: "Europe/London", rate: 0.008, step: 1, deliveryFee: 4, freeDeliveryFrom: 50 },
  { country: "Ireland", timezone: "Europe/Dublin", ...euros },
  { country: "Germany", timezone: "Europe/Berlin", ...euros },
  { country: "France", timezone: "Europe/Paris", ...euros },
  { country: "Spain", timezone: "Europe/Madrid", ...euros },
  { country: "Italy", timezone: "Europe/Rome", ...euros },
  { country: "Netherlands", timezone: "Europe/Amsterdam", ...euros },
  { country: "United States", currency: "USD", symbol: "$", timezone: "America/New_York", ...dollars },
  { country: "Canada", currency: "CAD", symbol: "C$", timezone: "America/Toronto", ...dollars },
  { country: "Australia", currency: "AUD", symbol: "A$", timezone: "Australia/Sydney", ...dollars },
  { country: "South Africa", currency: "ZAR", symbol: "R", timezone: "Africa/Johannesburg", rate: 0.12, step: 10, deliveryFee: 80, freeDeliveryFrom: 800 },
  { country: "Nigeria", currency: "NGN", symbol: "₦", timezone: "Africa/Lagos", rate: 6, step: 500, deliveryFee: 2500, freeDeliveryFrom: 50000 }
];

export const placeOf = (country: string) => places.find((place) => place.country === country) ?? places[0]!;

const priceIn = ({ rate, step }: Place, rupees: number) => Math.max(step, Math.round((rupees * rate) / step) * step);

/** The kit with prices that make sense in this country. */
export const kitIn = (kit: ShopKit, place: Place): ShopKit => ({ ...kit, products: kit.products.map((product) => ({ ...product, price: priceIn(place, product.price) })) });
