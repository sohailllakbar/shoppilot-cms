/**
 * What people are used to in the country of a shop: how a day and a price are written, which words they use,
 * and how they measure. This file stands twice, here and in the other half of the project (packages/shared/src/habits.ts
 * and apps/api/src/utils/habits.ts), word for word the same. A test makes sure of it.
 */

export const isAmerican = (country?: string | null) => /^(the )?(united states( of america)?|u\.?s\.?a?\.?)$/i.test(country?.trim() ?? "");

const locales: Record<string, string> = { Pakistan: "en-PK", India: "en-IN", Bangladesh: "en-IN", Canada: "en-CA" };

/** How this country writes a day in English: "5 Jan 2027" in London, "Jan 5, 2027" in New York. */
export const localeOf = (country?: string | null) => {
  const name = country?.trim();
  if (!name) return "en-PK";
  return isAmerican(name) ? "en-US" : (locales[name] ?? "en-GB");
};

/** "£45K" and "C$45K", but "Rs 45K" and "AED 45K": a sign stands close to its number, letters do not. */
export const withSign = (symbol: string, number: string) => `${symbol}${/[£$€¥₹৳₺₦]$/.test(symbol) ? "" : " "}${number}`;

/** "£45", "Rs 4,500" or "£45.50". */
export const priceText = (symbol: string, amount: number, digits = Number.isInteger(amount) ? 0 : 2) =>
  withSign(symbol, new Intl.NumberFormat("en-PK", { minimumFractionDigits: digits, maximumFractionDigits: 2 }).format(amount));

const americanWords: Array<[british: string, american: string]> = [
  ["colour", "color"],
  ["favourite", "favorite"],
  ["jewellery", "jewelry"],
  ["jeweller", "jeweler"],
  ["\\bgrey\\b", "gray"],
  ["metre", "meter"],
  ["\\bcentred\\b", "centered"],
  ["\\bcentre\\b", "center"],
  ["cancelled", "canceled"],
  ["customised", "customized"],
  ["\\bparcel", "package"],
  ["\\bcourier", "carrier"],
  ["\\bpostcode", "ZIP code"],
  ["\\btrousers\\b", "pants"],
  ["\\bwaistcoat", "vest"],
  ["\\badverts\\b", "ads"],
  ["\\btick\\b", "check"]
];
// A place for a value, such as {courier}, is found first, so that its name stays as the code knows it.
const american = new RegExp(`\\{\\w+\\}|${americanWords.map(([british]) => `(${british})`).join("|")}`, "gi");

/** The same sentence as an American would write it. Only for the words of the shop system, never for those of an owner. */
export const inAmerican = (text: string) =>
  text.replace(american, (found, ...groups: unknown[]) => {
    const word = americanWords[groups.slice(0, americanWords.length).findIndex((group) => group !== undefined)]?.[1];
    if (!word) return found;
    return /^[A-Z]/.test(found) ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  });

const neat = (value: number) => String(value >= 4 ? Math.round(value * 2) / 2 : Math.round(value * 10) / 10);
const each = (numbers: string, factor: number) => numbers.replace(/\d+(?:\.\d+)?/g, (number) => neat(Number(number) * factor));
const exact = (value: number) => String(Math.round(value * 10) / 10);

/** Centimetres, millilitres and grams as inches, fluid ounces and ounces. Millimetres stay: they are only used for stones and bands. */
export const inAmericanUnits = (text: string, { keepsGrams = false } = {}) => {
  const lengths = text
    .replace(/at 30 degrees/g, "in cold water")
    .replace(/at 40 degrees/g, "in warm water")
    // Two pieces of the same square, not three lengths.
    .replace(/\b([2-9]) × (\d+(?:\.\d+)?) × \2 cm\b/g, (_, pieces: string, side: string) => `${pieces} × ${each(side, 1 / 2.54)} × ${each(side, 1 / 2.54)} in`)
    .replace(/(\d+(?:\.\d+)?(?:(?: [x×] | to |-|, | and )\d+(?:\.\d+)?)*) cm\b/g, (_, numbers: string) => `${each(numbers, 1 / 2.54)} in`)
    .replace(/\b(\d+(?:\.\d+)?) (?:m|metres?)\b/g, (_, number: string) => `${exact(Number(number) * 3.281)} ft`)
    .replace(/\b(\d+(?:\.\d+)?) ml\b/g, (_, number: string) => `${exact(Number(number) / 29.574)} fl oz`);
  return keepsGrams
    ? lengths
    : lengths.replace(/\b(\d+(?:\.\d+)?) kg\b/g, (_, number: string) => `${exact(Number(number) * 2.205)} lb`).replace(/\b(\d+(?:\.\d+)?) g\b/g, (_, number: string) => `${exact(Number(number) / 28.35)} oz`);
};

/** Which shoe sizes stand on a box there. */
export const shoeSizesOf = (country?: string | null): "EU" | "UK" | "US" => (isAmerican(country) || country === "Canada" ? "US" : country === "United Kingdom" || country === "Ireland" ? "UK" : "EU");

type Habit = {
  /** Two cities that everybody knows, for examples. */
  cities: [string, string];
  /** What the tax on sales is called. */
  tax: string;
  /** The number a business writes on its invoices. Empty where that is not usual. */
  taxNumber: string;
  /** An example for a phone number. */
  phone: string;
  /** The day for which everybody buys presents. */
  feast: string;
  /** Apps with which people send money to a shop. */
  wallets: string[];
  /** How a bank account is written down. */
  account: string;
};

const euro = { tax: "VAT", taxNumber: "VAT number", feast: "Christmas", wallets: ["PayPal", "Revolut"], account: "IBAN" };
const gulf = { tax: "VAT", taxNumber: "TRN", feast: "Eid", wallets: [], account: "IBAN" };
const habits: Record<string, Habit> = {
  Pakistan: { cities: ["Lahore", "Karachi"], tax: "GST", taxNumber: "NTN", phone: "0300 1234567", feast: "Eid", wallets: ["Easypaisa", "JazzCash", "SadaPay", "NayaPay"], account: "IBAN or account number" },
  India: { cities: ["Mumbai", "Delhi"], tax: "GST", taxNumber: "GSTIN", phone: "98765 43210", feast: "Diwali", wallets: ["Google Pay", "PhonePe", "Paytm"], account: "Account number and IFSC" },
  Bangladesh: { cities: ["Dhaka", "Chattogram"], tax: "VAT", taxNumber: "BIN", phone: "01712 345678", feast: "Eid", wallets: ["bKash", "Nagad", "Rocket"], account: "Account number" },
  "United Arab Emirates": { ...gulf, cities: ["Dubai", "Abu Dhabi"], phone: "050 123 4567" },
  "Saudi Arabia": { ...gulf, cities: ["Riyadh", "Jeddah"], taxNumber: "VAT number", phone: "050 123 4567", wallets: ["STC Pay"] },
  Qatar: { ...gulf, cities: ["Doha", "Al Rayyan"], tax: "VAT", taxNumber: "", phone: "+974 3312 3456" },
  Turkey: { cities: ["Istanbul", "Ankara"], tax: "VAT", taxNumber: "Tax number", phone: "0532 123 45 67", feast: "New Year", wallets: ["Papara"], account: "IBAN" },
  Malaysia: { cities: ["Kuala Lumpur", "Penang"], tax: "SST", taxNumber: "SST number", phone: "012-345 6789", feast: "Hari Raya", wallets: ["Touch 'n Go", "GrabPay"], account: "Account number" },
  Singapore: { cities: ["Orchard Road", "Tampines"], tax: "GST", taxNumber: "GST number", phone: "+65 8123 4567", feast: "Christmas", wallets: ["PayNow", "GrabPay"], account: "Account number" },
  "United Kingdom": { ...euro, cities: ["London", "Manchester"], phone: "07700 900123", wallets: ["PayPal", "Revolut", "Monzo"], account: "Sort code and account number" },
  Ireland: { ...euro, cities: ["Dublin", "Cork"], phone: "085 123 4567" },
  Germany: { ...euro, cities: ["Berlin", "Munich"], phone: "+49 1512 3456789", taxNumber: "VAT ID" },
  France: { ...euro, cities: ["Paris", "Lyon"], phone: "+33 6 12 34 56 78" },
  Spain: { ...euro, cities: ["Madrid", "Barcelona"], phone: "+34 612 34 56 78", wallets: ["Bizum", "PayPal"] },
  Italy: { ...euro, cities: ["Milan", "Rome"], phone: "+39 312 345 6789", wallets: ["Satispay", "PayPal"] },
  Netherlands: { ...euro, cities: ["Amsterdam", "Rotterdam"], phone: "+31 6 12345678" },
  "United States": { cities: ["New York", "Los Angeles"], tax: "Sales tax", taxNumber: "", phone: "(212) 555-0123", feast: "Christmas", wallets: ["Zelle", "Venmo", "Cash App", "PayPal"], account: "Routing and account number" },
  Canada: { cities: ["Toronto", "Vancouver"], tax: "HST", taxNumber: "GST/HST number", phone: "(416) 555-0123", feast: "Christmas", wallets: ["Interac e-Transfer", "PayPal"], account: "Transit, institution and account number" },
  Australia: { cities: ["Sydney", "Melbourne"], tax: "GST", taxNumber: "ABN", phone: "+61 412 345 678", feast: "Christmas", wallets: ["PayID", "PayPal"], account: "BSB and account number" },
  "South Africa": { cities: ["Cape Town", "Johannesburg"], tax: "VAT", taxNumber: "VAT number", phone: "+27 82 123 4567", feast: "Christmas", wallets: ["SnapScan"], account: "Branch code and account number" },
  Nigeria: { cities: ["Lagos", "Abuja"], tax: "VAT", taxNumber: "TIN", phone: "+234 802 123 4567", feast: "Christmas", wallets: ["OPay", "PalmPay"], account: "Account number" }
};
const plain: Habit = { cities: ["the city", "the coast"], tax: "Tax", taxNumber: "Tax number", phone: "", feast: "New Year", wallets: ["PayPal"], account: "IBAN or account number" };

export const habitsOf = (country?: string | null): Habit => {
  const name = country?.trim();
  return name ? (habits[isAmerican(name) ? "United States" : name] ?? plain) : habits.Pakistan!;
};

/** Where festive clothes are a gharara and a saree, and cloth is also sold unstitched. */
export const wearsEastern = (country?: string | null) => !country?.trim() || ["Pakistan", "India", "Bangladesh", "United Arab Emirates", "Saudi Arabia", "Qatar"].includes(country.trim());

/** Where a shirt costs thousands: an example of 45 would look like a mistake. */
export const hasLargePrices = (country?: string | null) => !country?.trim() || ["Pakistan", "India", "Bangladesh", "Nigeria", "Turkey"].includes(country.trim());

/** Where people expect to pay at the door. Elsewhere a shop starts without it, and the owner can switch it on. */
export const paysAtTheDoor = (country?: string | null) => wearsEastern(country) || ["Turkey", "Malaysia", "Nigeria", "South Africa"].includes(country?.trim() ?? "");

/** So many days the law there gives a buyer to send back what was ordered online. 0 where a shop decides for itself. */
export const daysToSendBack = (country?: string | null) => (["United Kingdom", "Ireland", "Germany", "France", "Spain", "Italy", "Netherlands", "Turkey"].includes(country?.trim() ?? "") ? 14 : 0);

/** In the USA and Canada the tax comes on top of a price. Everywhere else shoppers see the price with it. */
export const taxComesOnTop = (country?: string | null) => isAmerican(country) || country?.trim() === "Canada";
