export type Country = { name: string; currency: string; symbol: string; timezone: string };

const euro = { currency: "EUR", symbol: "€" };

/** Where a shop can stand. The same list as `shopKits/places.ts` in the API, without its prices. */
export const countries: Country[] = [
  { name: "Pakistan", currency: "PKR", symbol: "Rs", timezone: "Asia/Karachi" },
  { name: "India", currency: "INR", symbol: "₹", timezone: "Asia/Kolkata" },
  { name: "Bangladesh", currency: "BDT", symbol: "৳", timezone: "Asia/Dhaka" },
  { name: "United Arab Emirates", currency: "AED", symbol: "AED", timezone: "Asia/Dubai" },
  { name: "Saudi Arabia", currency: "SAR", symbol: "SAR", timezone: "Asia/Riyadh" },
  { name: "Qatar", currency: "QAR", symbol: "QAR", timezone: "Asia/Qatar" },
  { name: "Turkey", currency: "TRY", symbol: "₺", timezone: "Europe/Istanbul" },
  { name: "Malaysia", currency: "MYR", symbol: "RM", timezone: "Asia/Kuala_Lumpur" },
  { name: "Singapore", currency: "SGD", symbol: "S$", timezone: "Asia/Singapore" },
  { name: "United Kingdom", currency: "GBP", symbol: "£", timezone: "Europe/London" },
  { name: "Ireland", ...euro, timezone: "Europe/Dublin" },
  { name: "Germany", ...euro, timezone: "Europe/Berlin" },
  { name: "France", ...euro, timezone: "Europe/Paris" },
  { name: "Spain", ...euro, timezone: "Europe/Madrid" },
  { name: "Italy", ...euro, timezone: "Europe/Rome" },
  { name: "Netherlands", ...euro, timezone: "Europe/Amsterdam" },
  { name: "United States", currency: "USD", symbol: "$", timezone: "America/New_York" },
  { name: "Canada", currency: "CAD", symbol: "C$", timezone: "America/Toronto" },
  { name: "Australia", currency: "AUD", symbol: "A$", timezone: "Australia/Sydney" },
  { name: "South Africa", currency: "ZAR", symbol: "R", timezone: "Africa/Johannesburg" },
  { name: "Nigeria", currency: "NGN", symbol: "₦", timezone: "Africa/Lagos" }
];
