import { inSentence as withThe, isGiftCode, type SelectedOptionSnapshot, say } from "@shoppilot/shared";
import type { DiscountLine } from "@shoppilot/shared";
import type { Order } from "../types";

/** Where an order by hand came from. "counter": paid and taken along, there is no parcel. */
export type Channel = "whatsapp" | "phone" | "social" | "counter";
export const channelName: Record<Channel, string> = { whatsapp: "WhatsApp", phone: "Phone call", social: "Message", counter: "At the counter" };

export type Line = {
  product: string;
  name: string;
  image: string;
  price: number;
  /** How many there are of exactly this size. */
  stock: number;
  quantity: number;
  selectedOptions: SelectedOptionSnapshot[];
  variantId: string;
};

type AddressField = { label: string; isRequired: boolean; hint?: string; example?: string; choices?: Array<[kept: string, shown: string]> };
/** The fields that an address has in the country of the parcel (apps/api/src/utils/address.ts). */
export type AddressForm = { country: string; street: string; city: string | null; region: AddressField | null; postcode: AddressField | null; code: AddressField | null; isPostcodeFirst: boolean };
/** Until the first sum has brought the real one. */
export const plainForm: AddressForm = { country: "", street: "House number, street and area", city: "City", region: null, postcode: null, code: null, isPostcodeFirst: false };

export type Draft = {
  ticket: string;
  from: Channel;
  lines: Line[];
  name: string;
  phone: string;
  email: string;
  /** Empty is the country of the shop. */
  country: string;
  address: string;
  city: string;
  region: string;
  postcode: string;
  addressCode: string;
  note: string;
  pay: string;
  isPaid: boolean;
  code: string;
  /** The code of a gift card, or more than one with a comma between them. */
  giftCard: string;
  less: string;
  lessReason: string;
};

export type KnownPerson = Pick<Draft, "name" | "phone" | "email" | "country" | "address" | "city" | "region" | "postcode" | "addressCode"> & { key: string; orders: number; /** Parcels nobody took. */ cameBack?: number; lastOrderAt: string };

export type Quote = {
  items: Array<{ name: string; price: number; quantity: number; total: number }>;
  freeGift: { name: string; image: string } | null;
  subtotal: number;
  discount: number;
  discountLines: DiscountLine[];
  deliveryFee: number;
  estimatedDays: string;
  taxLines: Array<{ label: string; amount: number; included: boolean }>;
  /** Taxes that come on top once the state is there. */
  taxWaiting?: string[];
  totalAmount: number;
  /** What gift cards pay, and what they leave. */
  credits: Array<{ end: string; amount: number; left: number }>;
  toPay: number;
  /** All that the shop sends to, its own first. */
  countries: string[];
  cities: string[];
  address: AddressForm;
  cityNeeded: boolean;
  problem: string;
};

/** Only pages on https have crypto.randomUUID, and a shop may try this on its own network. */
export const newTicket = () => {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const digits = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${digits.slice(0, 8)}-${digits.slice(8, 12)}-4${digits.slice(13, 16)}-a${digits.slice(17, 20)}-${digits.slice(20)}`;
};

export const emptyDraft = (from: Channel): Draft => ({ ticket: newTicket(), from, lines: [], name: "", phone: "", email: "", country: "", address: "", city: "", region: "", postcode: "", addressCode: "", note: "", pay: "", isPaid: false, code: "", giftCard: "", less: "", lessReason: "" });

const sameLine = (a: Line, b: Line) => a.product === b.product && JSON.stringify(a.selectedOptions) === JSON.stringify(b.selectedOptions);
/** Two rings with different names on them come from the same pile. */
const samePile = (a: Line, b: Line) => a.product === b.product && a.variantId === b.variantId;
export const roomFor = (lines: Line[], line: Line) => line.stock - lines.filter((each) => each !== line && samePile(each, line)).reduce((sum, each) => sum + each.quantity, 0);

/** The same product in the same size is one line with one more piece. */
export const addLine = (lines: Line[], line: Line): Line[] => {
  const at = lines.findIndex((each) => sameLine(each, line));
  if (at < 0) return [...lines, line];
  return lines.map((each, index) => (index === at ? { ...each, quantity: Math.min(each.quantity + line.quantity, roomFor(lines, each)) } : each));
};

/** What stands in the field for gift cards, one by one. */
const cardsIn = ({ giftCard }: Pick<Draft, "giftCard">) => giftCard.split(",").map((each) => each.trim()).filter(Boolean);

/** What the server needs to work out the sum. A code that is only half typed waits. */
export const quoteBody = ({ from, lines, country, region, city, code, giftCard, pay, phone, email, less, lessReason }: Draft) => ({
  from,
  items: lines.map(({ product, quantity, selectedOptions, variantId }) => ({ product, quantity, selectedOptions, selectedVariantId: variantId })),
  country: from === "counter" ? "" : country,
  region: from === "counter" ? "" : region.trim(),
  city: from === "counter" ? "" : city.trim(),
  couponCode: code.trim(),
  giftCodes: cardsIn({ giftCard }).filter(isGiftCode),
  paymentMethod: pay,
  customerPhone: phone.trim(),
  customerEmail: email.trim(),
  less: Number(less) || 0,
  lessReason: lessReason.trim()
});

export const orderBody = (draft: Draft, expected?: Pick<Quote, "totalAmount" | "toPay">) => ({
  ...quoteBody(draft),
  ticket: draft.ticket,
  customerName: draft.name.trim(),
  shippingAddress: draft.address.trim(),
  postcode: draft.postcode.trim(),
  addressCode: draft.addressCode.trim(),
  deliveryNote: draft.note.trim(),
  isPaid: draft.isPaid && draft.pay !== "cash_on_delivery",
  ...(expected ? { expectedTotal: expected.totalAmount, expectedToPay: expected.toPay } : {})
});

export type Field = "lines" | "phone" | "name" | "country" | "address" | "city" | "region" | "postcode" | "addressCode" | "email" | "giftCard";
export type Problem = { field: Field | ""; text: string };

/** What the API calls the fields of this page. */
const apiNames: Record<string, Field> = { customerPhone: "phone", customerName: "name", customerEmail: "email", country: "country", shippingAddress: "address", city: "city", region: "region", postcode: "postcode", addressCode: "addressCode" };
/** The first field that the API has refused. */
export const refusedField = (errors: Array<{ field: string; message: string }> = []): Problem | null => {
  const found = errors.find(({ field }) => apiNames[field]);
  return found ? { field: apiNames[found.field]!, text: found.message } : null;
};

/** What is not on the list of this country counts as empty. */
export const isAnswered = ({ choices }: AddressField, value: string) => (choices ? choices.some(([kept]) => kept === value) : Boolean(value.trim()));

/** "Town or city" in the middle of a sentence. "ZIP code" stays. */
const inSentence = (label: string) => (/^[A-Z][a-z]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label);

/** For a parcel to another country. 0300 1234567 could be a stranger's number there. */
export const hasCountryCode = (phone: string) => /^\s*\(?(?:\+|00)/.test(phone);

/** The first thing that is missing, in the order of the page. `countries`: all that the shop sends to, its own first. */
export const missingIn = (draft: Draft, { city, region, postcode }: AddressForm = plainForm, countries: string[] = []): Problem | null => {
  if (!draft.lines.length) return { field: "lines", text: "Choose at least one product." };
  if (draft.email.trim() && !/^\S+@\S+\.\S+$/.test(draft.email.trim())) return { field: "email", text: "Please check the email address." };
  if (!cardsIn(draft).every(isGiftCode)) return { field: "giftCard", text: "Please check the code of the gift card. It has 12 letters and numbers after GC." };
  if (draft.from === "counter") return null;
  if (draft.phone.replace(/\D/g, "").length < 7) return { field: "phone", text: say("Please write the phone number. The courier needs it.") };
  if (draft.country && countries[0] && draft.country !== countries[0] && !hasCountryCode(draft.phone)) return { field: "phone", text: "Please start the phone number with its country code, such as +44." };
  if (!draft.name.trim()) return { field: "name", text: "Please write the name." };
  if (draft.country && countries.length && !countries.includes(draft.country)) return { field: "country", text: `You do not send to ${withThe(draft.country)}. Please choose another country.` };
  if (!draft.address.trim()) return { field: "address", text: "Please write the address." };
  // Where a city is enough, an order may also do without it.
  if (city && (region || postcode) && !draft.city.trim()) return { field: "city", text: `Please write the ${inSentence(city)}.` };
  if (region?.isRequired && !isAnswered(region, draft.region)) return { field: "region", text: `Please ${region.choices ? "choose" : "write"} the ${inSentence(region.label)}.` };
  if (postcode?.isRequired && !draft.postcode.trim()) return { field: "postcode", text: `Please write the ${inSentence(postcode.label)}.` };
  return null;
};

const place = "order-by-hand";

/** A call or a refresh in between must not cost the order. It is gone when the browser is closed. */
export const keepDraft = (draft: Draft | null) => {
  if (draft?.lines.length || draft?.name || draft?.phone) window.sessionStorage.setItem(place, JSON.stringify(draft));
  else window.sessionStorage.removeItem(place);
};

export const readDraft = (): Draft | null => {
  try {
    const kept = JSON.parse(window.sessionStorage.getItem(place) ?? "null") as Draft | null;
    return kept?.ticket && Array.isArray(kept.lines) && kept.from in channelName ? { ...emptyDraft(kept.from), ...kept } : null;
  } catch {
    return null;
  }
};

export type TakenOrder = Order;
