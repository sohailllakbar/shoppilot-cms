import { setSaving } from "@shoppilot/shared";
import type { PickedProduct } from "../components/ProductPicker";
import { toStoreDay } from "../lib/storeDay";
import type { Offer, OfferKind, OfferPayload, OfferScope } from "./types";

/** Numbers are text while somebody types. */
export type OfferFormData = {
  kind: OfferKind;
  name: string;
  products: PickedProduct[];
  /** Percent off, or an amount of money: the price of a set, or what comes off a first order. */
  way: "percent" | "money";
  percent: string;
  money: string;
  buy: string;
  free: string;
  scope: OfferScope;
  category: string;
  startDate: string;
  endDate: string;
};

export const maxInSet = 6;

export const emptyForm = (kind: OfferKind): OfferFormData => ({ kind, name: "", products: [], way: "percent", percent: kind === "more" ? "100" : "10", money: "", buy: "2", free: "1", scope: "all", category: "", startDate: "", endDate: "" });

export const formOf = (offer: Offer, timeZone?: string): OfferFormData => {
  const money = offer.kind === "set" ? offer.price : offer.amount;
  // An old offer runs again with new days.
  const day = (value: string | null) => (offer.status === "ended" ? "" : toStoreDay(value, timeZone));
  return {
    kind: offer.kind,
    name: offer.name,
    products: offer.products,
    way: money ? "money" : "percent",
    percent: String(offer.percent ?? 10),
    money: money ? String(money) : "",
    buy: String(offer.buy ?? 2),
    free: String(offer.free ?? 1),
    scope: offer.scope,
    category: offer.category ?? "",
    startDate: day(offer.startDate),
    endDate: day(offer.endDate)
  };
};

export const numberOf = (text: string) => Number(text.replace(/,/g, "").trim() || NaN);
const isWhole = (text: string, from: number, to: number) => Number.isInteger(numberOf(text)) && numberOf(text) >= from && numberOf(text) <= to;

/** What a set costs one by one, and what a shopper saves. */
export const setPrices = ({ products, way, percent, money }: OfferFormData) => {
  const prices = products.map(({ lowest = 0 }) => ({ price: lowest, lowest }));
  const apart = prices.reduce((sum, { price }) => sum + price, 0);
  const terms = way === "percent" ? { percent: numberOf(percent) || 0 } : { price: numberOf(money) || 0 };
  const saving = products.length > 1 && (terms.percent || terms.price) ? setSaving(terms, prices) : 0;
  return { apart, saving: saving < apart ? saving : 0 };
};

/** The words shoppers see when the owner writes none. Only a set needs a name of its own. */
export const usualName = (form: OfferFormData, formatMoney: (value: number) => string) => {
  const money = numberOf(form.money);
  if (form.kind === "more") {
    const less = numberOf(form.percent);
    return `Buy ${form.buy || "2"}, get ${form.free || "1"} ${less === 100 ? "free" : less === 50 ? "at half price" : `for ${less || 0}% less`}`;
  }
  if (form.kind === "gift") return form.products[0] && money > 0 ? `Free ${form.products[0].name} from ${formatMoney(money)}`.slice(0, 60) : "";
  if (form.kind === "first") return form.way === "percent" ? `${form.percent || "10"}% off your first order` : money > 0 ? `${formatMoney(money)} off your first order` : "";
  return "";
};

/** The first thing that is missing, in words that say what to do. */
export const problemOf = (form: OfferFormData) => {
  if (form.kind === "set") {
    if (!form.name.trim()) return "Give this set a name. Shoppers see it.";
    if (form.products.length < 2) return "Choose at least 2 products.";
    if (form.way === "money" && !(numberOf(form.money) > 0)) return "Write the price of the whole set.";
    if (form.way === "money" && !setPrices(form).saving) return "One by one, these products do not cost more than this. Write a lower price.";
  }
  if (form.kind === "more") {
    if (!isWhole(form.buy, 1, 20)) return "Write how many they buy, from 1 to 20.";
    if (!isWhole(form.free, 1, 10)) return "Write how many they get, from 1 to 10.";
    if (form.scope === "category" && !form.category) return "Choose the category.";
    if (form.scope === "products" && !form.products.length) return "Choose the products.";
  }
  if (form.kind === "gift") {
    if (!form.products.length) return "Choose the gift.";
    if (!(numberOf(form.money) > 0)) return "Write from which amount the gift is free.";
  }
  if (form.kind === "first" && form.way === "money" && !(numberOf(form.money) > 0)) return "Write how much comes off.";
  if ((form.kind === "set" || form.kind === "first") && form.way === "percent" && !isWhole(form.percent, 1, 90)) return "Write how many percent, from 1 to 90.";
  if (form.startDate && form.endDate && form.endDate < form.startDate) return "The last day must be after the first day.";
  return "";
};

export const payloadOf = (form: OfferFormData, name: string): OfferPayload => {
  const shared = { kind: form.kind, name, startDate: form.startDate || null, endDate: form.endDate || null };
  const products = form.products.map(({ _id }) => _id);
  const percent = form.way === "percent" ? numberOf(form.percent) : null;
  const money = form.way === "money" ? numberOf(form.money) : null;
  if (form.kind === "set") return { ...shared, products, percent, price: money };
  if (form.kind === "more") return { ...shared, buy: numberOf(form.buy), free: numberOf(form.free), percent: numberOf(form.percent), scope: form.scope, products: form.scope === "products" ? products : [], category: form.scope === "category" ? form.category : null };
  if (form.kind === "gift") return { ...shared, products, amount: numberOf(form.money) };
  return { ...shared, percent, amount: money };
};
