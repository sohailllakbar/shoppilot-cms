import type { ValidationErrorDetail } from "./api-error.js";
import { worldCountries } from "./world.js";

/**
 * How an address looks in each country where a shop can stand (`shopKits/places.ts`), and a plain one for the
 * rest of the world. The checkout, the order by hand and the account draw the fields this file asks for, so
 * nothing about a country is written twice.
 */

/** A field that not every country has. */
export type AddressField = {
  label: string;
  isRequired: boolean;
  hint?: string;
  example?: string;
  /** What is kept, and what people read. Without a list it is typed. */
  choices?: Array<[kept: string, shown: string]>;
};

export type AddressForm = {
  country: string;
  /** What the first line is called, so that nothing is forgotten in it. */
  street: string;
  /** What the city is called there. Null in a country that is one city. */
  city: string | null;
  region: AddressField | null;
  postcode: AddressField | null;
  /** A short code that stands for the whole address. */
  code: AddressField | null;
  /** "10115 Berlin", not "Berlin 10115". */
  isPostcodeFirst: boolean;
};

export type TypedAddress = { shippingAddress: string; city?: string; region?: string; postcode?: string; addressCode?: string };
export type Address = { street: string; city: string; region: string; postcode: string; addressCode: string; country: string };

type Rule = {
  street?: string;
  city?: string | null;
  region?: Omit<AddressField, "isRequired"> & { isOptional?: true };
  postcode?: { label?: string; example?: string; hint?: string; isOptional?: true; /** Without one it is kept as it was typed. */ pattern?: RegExp; /** Gets big letters and numbers only, and puts the space or line where it belongs. */ tidy?: (signs: string) => string };
  code?: { label: string; example: string; hint: string; pattern: RegExp };
  /** What follows the street. A comma stands between the lists, a space inside them. */
  order?: Array<Array<"city" | "region" | "postcode" | "addressCode">>;
};

const same = (names: string): Array<[string, string]> => names.split(", ").map((name) => [name, name]);
const coded = (pairs: string): Array<[string, string]> => pairs.split(", ").map((pair) => [pair.slice(0, pair.indexOf(" ")), pair.slice(pair.indexOf(" ") + 1)]);
const splitAt = (at: number, sign: string) => (signs: string) => (signs.length > at ? `${signs.slice(0, at)}${sign}${signs.slice(at)}` : signs);
const flatToo = "Street address and apartment number";
const houseNumberLast = "Street and house number";
const digits = (count: number) => new RegExp(`^\\d{${count}}$`);

/** "10115 Berlin". */
const postcodeThenCity: Rule["order"] = [["postcode", "city"]];

const rules: Record<string, Rule> = {
  Pakistan: {},
  Qatar: { street: "Building, street and zone number", city: "City or area" },
  India: {
    region: {
      label: "State",
      choices: same(
        "Andaman and Nicobar Islands, Andhra Pradesh, Arunachal Pradesh, Assam, Bihar, Chandigarh, Chhattisgarh, Dadra and Nagar Haveli and Daman and Diu, Delhi, Goa, Gujarat, Haryana, Himachal Pradesh, Jammu and Kashmir, Jharkhand, Karnataka, Kerala, Ladakh, Lakshadweep, Madhya Pradesh, Maharashtra, Manipur, Meghalaya, Mizoram, Nagaland, Odisha, Puducherry, Punjab, Rajasthan, Sikkim, Tamil Nadu, Telangana, Tripura, Uttar Pradesh, Uttarakhand, West Bengal"
      )
    },
    postcode: { label: "PIN code", example: "400001", pattern: /^[1-9]\d{5}$/ },
    order: [["city"], ["region", "postcode"]]
  },
  Bangladesh: { postcode: { example: "1205", isOptional: true, pattern: digits(4) }, order: [["city", "postcode"]] },
  "United Arab Emirates": {
    street: "Flat or villa, building and street",
    city: "Area",
    region: { label: "Emirate", choices: same("Abu Dhabi, Ajman, Dubai, Fujairah, Ras Al Khaimah, Sharjah, Umm Al Quwain") },
    order: [["city"], ["region"]]
  },
  "Saudi Arabia": {
    postcode: { example: "12214", pattern: /^\d{5}(-\d{4})?$/, tidy: splitAt(5, "-") },
    // Since January 2026 couriers there may not take a parcel without the national address. Its short form is enough.
    code: { label: "Short national address", example: "RRRD2929", hint: "4 letters and 4 numbers, from Tawakkalna or Absher. Without it, write your whole national address above: couriers may not take a parcel otherwise.", pattern: /^[A-Z]{4}\d{4}$/ },
    order: [["addressCode"], ["city", "postcode"]]
  },
  Turkey: { city: "District", region: { label: "Province", example: "İstanbul" }, postcode: { example: "34710", isOptional: true, pattern: digits(5) }, order: [["postcode", "city"], ["region"]] },
  Malaysia: {
    region: { label: "State", choices: same("Johor, Kedah, Kelantan, Kuala Lumpur, Labuan, Melaka, Negeri Sembilan, Pahang, Penang, Perak, Perlis, Putrajaya, Sabah, Sarawak, Selangor, Terengganu") },
    postcode: { example: "50480", pattern: digits(5) },
    order: [["postcode", "city"], ["region"]]
  },
  Singapore: { street: "Block, street and unit number", city: null, postcode: { example: "018956", pattern: digits(6) }, order: [["city", "postcode"]] },
  "United Kingdom": { street: "House number and street", city: "Town or city", postcode: { example: "SW1A 1AA", pattern: /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/, tidy: (signs) => (signs.length > 4 ? `${signs.slice(0, -3)} ${signs.slice(-3)}` : signs) }, order: [["city"], ["postcode"]] },
  Ireland: {
    street: "House number and street",
    city: "Town or city",
    region: {
      label: "County",
      choices: same("Carlow, Cavan, Clare, Cork, Donegal, Dublin, Galway, Kerry, Kildare, Kilkenny, Laois, Leitrim, Limerick, Longford, Louth, Mayo, Meath, Monaghan, Offaly, Roscommon, Sligo, Tipperary, Waterford, Westmeath, Wexford, Wicklow").map(([name]) => [`Co. ${name}`, name])
    },
    postcode: { label: "Eircode", example: "D02 AF30", isOptional: true, hint: "It leads the courier to your door.", pattern: /^([A-Z]\d\d|D6W) [A-Z\d]{4}$/, tidy: splitAt(3, " ") },
    order: [["city"], ["region"], ["postcode"]]
  },
  Germany: { street: houseNumberLast, postcode: { example: "10115", pattern: digits(5) }, order: postcodeThenCity },
  France: { street: "House number and street", postcode: { example: "75001", pattern: digits(5) }, order: postcodeThenCity },
  Spain: { street: "Street, number, floor and door", region: { label: "Province", example: "Madrid" }, postcode: { example: "28013", pattern: digits(5) }, order: [["postcode", "city"], ["region"]] },
  Italy: { street: houseNumberLast, region: { label: "Province", example: "MI" }, postcode: { example: "20121", pattern: digits(5) }, order: [["postcode", "city", "region"]] },
  Netherlands: { street: houseNumberLast, postcode: { example: "1012 AB", pattern: /^[1-9]\d{3} [A-Z]{2}$/, tidy: splitAt(4, " ") }, order: postcodeThenCity },
  "United States": {
    street: flatToo,
    region: {
      label: "State",
      choices: coded(
        "AL Alabama, AK Alaska, AS American Samoa, AZ Arizona, AR Arkansas, AA Armed Forces Americas, AE Armed Forces Europe, AP Armed Forces Pacific, CA California, CO Colorado, CT Connecticut, DE Delaware, DC District of Columbia, FL Florida, GA Georgia, GU Guam, HI Hawaii, ID Idaho, IL Illinois, IN Indiana, IA Iowa, KS Kansas, KY Kentucky, LA Louisiana, ME Maine, MD Maryland, MA Massachusetts, MI Michigan, MN Minnesota, MS Mississippi, MO Missouri, MT Montana, NE Nebraska, NV Nevada, NH New Hampshire, NJ New Jersey, NM New Mexico, NY New York, NC North Carolina, ND North Dakota, MP Northern Mariana Islands, OH Ohio, OK Oklahoma, OR Oregon, PA Pennsylvania, PR Puerto Rico, RI Rhode Island, SC South Carolina, SD South Dakota, TN Tennessee, TX Texas, UT Utah, VT Vermont, VI Virgin Islands, VA Virginia, WA Washington, WV West Virginia, WI Wisconsin, WY Wyoming"
      )
    },
    postcode: { label: "ZIP code", example: "78701", pattern: /^\d{5}(-\d{4})?$/, tidy: splitAt(5, "-") },
    order: [["city"], ["region", "postcode"]]
  },
  Canada: {
    street: flatToo,
    region: { label: "Province", choices: coded("AB Alberta, BC British Columbia, MB Manitoba, NB New Brunswick, NL Newfoundland and Labrador, NT Northwest Territories, NS Nova Scotia, NU Nunavut, ON Ontario, PE Prince Edward Island, QC Quebec, SK Saskatchewan, YT Yukon") },
    postcode: { label: "Postal code", example: "M5V 3L9", pattern: /^[ABCEGHJ-NPRSTVXY]\d[A-Z] \d[A-Z]\d$/, tidy: splitAt(3, " ") },
    order: [["city"], ["region", "postcode"]]
  },
  Australia: {
    street: flatToo,
    city: "Suburb or city",
    region: { label: "State", choices: coded("ACT Australian Capital Territory, NSW New South Wales, NT Northern Territory, QLD Queensland, SA South Australia, TAS Tasmania, VIC Victoria, WA Western Australia") },
    postcode: { example: "3000", pattern: digits(4) },
    order: [["city", "region", "postcode"]]
  },
  "South Africa": {
    region: { label: "Province", choices: same("Eastern Cape, Free State, Gauteng, KwaZulu-Natal, Limpopo, Mpumalanga, North West, Northern Cape, Western Cape") },
    postcode: { example: "8001", pattern: digits(4) },
    order: [["city"], ["region"], ["postcode"]]
  },
  Nigeria: {
    region: {
      label: "State",
      choices: same("Abia, Abuja (FCT), Adamawa, Akwa Ibom, Anambra, Bauchi, Bayelsa, Benue, Borno, Cross River, Delta, Ebonyi, Edo, Ekiti, Enugu, Gombe, Imo, Jigawa, Kaduna, Kano, Katsina, Kebbi, Kogi, Kwara, Lagos, Nasarawa, Niger, Ogun, Ondo, Osun, Oyo, Plateau, Rivers, Sokoto, Taraba, Yobe, Zamfara")
    },
    postcode: { example: "101241", isOptional: true, pattern: digits(6) },
    order: [["city", "postcode"], ["region"]]
  }
};

/** What owners write when they do not take the country from the list. */
const otherNames: Record<string, string> = {
  us: "United States", usa: "United States", "united states of america": "United States", america: "United States",
  uk: "United Kingdom", "great britain": "United Kingdom", england: "United Kingdom", scotland: "United Kingdom", wales: "United Kingdom",
  uae: "United Arab Emirates", ksa: "Saudi Arabia", "türkiye": "Turkey", turkiye: "Turkey", "republic of ireland": "Ireland", holland: "Netherlands", "the netherlands": "Netherlands"
};
const plain = (text: string) => text.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();
const names = new Map([...worldCountries.map((name) => [plain(name), name] as const), ...Object.entries(otherNames)]);

/** The name we know a country by. A name that we do not know stays as it is. */
export const countryName = (country: string) => names.get(plain(country)) ?? country.trim();
export const isCountry = (country: string) => names.has(plain(country));

/** Most countries have postcodes, and the few without one leave the field empty. */
const otherCountry: Rule = { postcode: { isOptional: true }, order: [["city", "postcode"]] };
const ruleOf = (name: string): Rule => rules[name] ?? (isCountry(name) ? otherCountry : {});

/** Nothing extra is asked for in a country we do not know. */
export const addressFormOf = (country: string): AddressForm => {
  const name = countryName(country);
  const { street = "House number, street and area", city = "City", region, postcode, code, order } = ruleOf(name);
  const first = order?.flat() ?? [];
  return {
    country: name,
    street,
    city,
    region: region ? { label: region.label, isRequired: !region.isOptional, ...(region.hint ? { hint: region.hint } : {}), ...(region.example ? { example: region.example } : {}), ...(region.choices ? { choices: region.choices } : {}) } : null,
    postcode: postcode ? { label: postcode.label ?? "Postcode", isRequired: !postcode.isOptional, ...(postcode.example ? { example: postcode.example } : {}), ...(postcode.hint ? { hint: postcode.hint } : {}) } : null,
    code: code ? { label: code.label, isRequired: false, example: code.example, hint: code.hint } : null,
    isPostcodeFirst: first.includes("postcode") && first.indexOf("postcode") < first.indexOf("city")
  };
};

/** The short name that is kept for a state, whichever of its names was sent. Empty when it is not on the list of the country. */
export const regionOn = ({ region }: Pick<AddressForm, "region">, wanted?: string) => region?.choices?.find((choice) => choice.some((name) => plain(name) === plain(wanted ?? "")))?.[0] ?? "";

/** Phones in many countries write ٣ or ۳ for 3. */
const plainDigits = (text: string) => text.replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\u09e6-\u09ef]/g, (digit) => String((digit.charCodeAt(0) - (digit < "\u06f0" ? 0x660 : digit < "\u0966" ? 0x6f0 : digit < "\u09e6" ? 0x966 : 0x9e6)) % 10));
const signsOf = (text: string) => plainDigits(text).toUpperCase().replace(/[^A-Z\d]/g, "");

/** The address as it is kept, and what is missing or wrong in it. */
export const readAddress = (country: string, typed: TypedAddress): { address: Address; mistakes: ValidationErrorDetail[] } => {
  const form = addressFormOf(country);
  const rule = ruleOf(form.country);
  const mistakes: ValidationErrorDetail[] = [];
  const lower = (label: string) => (/^[A-Z][a-z]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label);
  const missing = (field: string, label: string) => mistakes.push({ field, message: `Please enter your ${lower(label)}.` });
  const wrong = (field: string, { label, example }: { label: string; example?: string }) => mistakes.push({ field, message: `Please check your ${lower(label)}. It looks like this: ${example}` });

  const city = form.city === null ? form.country : typed.city?.trim() ?? "";
  if (form.city && !city && (form.region || form.postcode)) missing("city", form.city);

  let region = "";
  if (form.region) {
    const wanted = typed.region?.trim() ?? "";
    const { choices, isRequired, label } = form.region;
    region = choices ? regionOn(form, wanted) : wanted.slice(0, 60);
    if (!region && (isRequired || wanted)) missing("region", label);
  }

  let postcode = "";
  if (form.postcode && rule.postcode) {
    const { pattern, tidy } = rule.postcode;
    const signs = signsOf(typed.postcode ?? "");
    postcode = pattern ? tidy?.(signs) ?? signs : plainDigits(typed.postcode ?? "").toUpperCase().replace(/\s+/g, " ").trim();
    if (!postcode && form.postcode.isRequired) missing("postcode", form.postcode.label);
    else if (postcode && pattern && !pattern.test(postcode)) wrong("postcode", form.postcode);
  }

  const addressCode = form.code ? signsOf(typed.addressCode ?? "") : "";
  if (addressCode && !rule.code!.pattern.test(addressCode)) wrong("addressCode", form.code!);

  return { address: { street: typed.shippingAddress.trim(), city, region, postcode, addressCode, country: form.country }, mistakes };
};

/** "the United Kingdom", but "Germany". The store has the same rule in packages/shared/src/countries.ts. */
export const needsArticle = /^(?:United |Bahamas|Comoros|Gambia|Isle of|Maldives|Philippines|Republic of|Democratic Republic|Seychelles)|(?:Islands|Netherlands|Republic)$/;
export const inSentence = (country: string) => (needsArticle.test(country) ? `the ${country}` : country);

export const isSameCountry = (one: string, other: string) => plain(countryName(one)) === plain(countryName(other));

/** On one line, as it is written in that country: "500 Congress Ave, Austin, TX 78701". The country stands at the end when it is not the one of the shop. */
export const addressText = ({ street, country, ...rest }: Address, home = country) =>
  [street, ...(ruleOf(country).order ?? [["city"] as const]).map((parts) => parts.map((part) => rest[part]).filter(Boolean).join(" ")), isSameCountry(country, home) ? "" : country].filter(Boolean).join(", ");

/** A courier in another country cannot call 0300 1234567, and on WhatsApp it could be the number of a stranger. */
export const phoneMistakes = (phone: string): ValidationErrorDetail[] =>
  /^\s*\(?(?:\+|00)/.test(plainDigits(phone)) ? [] : [{ field: "customerPhone", message: "Please start the phone number with its country code, such as +44." }];
