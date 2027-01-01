import { isSameCountry } from "./address.js";
import { normalizeCity } from "./delivery.js";
import { roundMoney } from "./money.js";

type Id = { toString: () => string };

export type TaxRuleLike = {
  name: string;
  label?: string | null;
  feeType: string;
  calculationType: string;
  priceMode: string;
  rate: number;
  fixedAmount: number;
  country?: string | null;
  province?: string | null;
  city?: string | null;
  appliesTo: string;
  productIds?: Id[];
  productCategories?: Id[];
  customerTypes: string[];
  paymentMethods: string[];
  shippingMethods: string[];
  minOrderAmount: number;
  maxOrderAmount?: number | null;
  isCompound: boolean;
  compoundOn: string[];
};

export type TaxInput = {
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  country?: string;
  /** The parcel goes to another country than that of the shop. */
  isAbroad?: boolean;
  province?: string;
  city?: string;
  customerType: string;
  paymentMethod?: string;
  shippingMethod?: string;
  items: Array<{ productId?: string; categoryId?: string; price?: number; quantity?: number; taxable?: boolean }>;
};

const lower = (value?: string | null) => value?.trim().toLowerCase() ?? "";

const placeMatches = (rule: TaxRuleLike, input: TaxInput) => {
  if (rule.country && input.country && !isSameCountry(rule.country, input.country)) return false;
  // There is a London in Canada too. A rule that only names a city or a state is about the one at home.
  if ((rule.city || rule.province) && !rule.country && input.isAbroad) return false;
  if (rule.province && input.province && lower(rule.province) !== lower(input.province)) return false;
  if (rule.city) return normalizeCity(rule.city) === normalizeCity(input.city ?? "");
  // A rule for a whole province cannot be decided without one, and must not reach everybody instead.
  return !rule.province || Boolean(input.province);
};

const isChosenItem = (rule: TaxRuleLike) => {
  const products = new Set((rule.productIds ?? []).map(String));
  const categories = new Set((rule.productCategories ?? []).map(String));
  return (item: TaxInput["items"][number]) =>
    item.taxable !== false && (rule.appliesTo === "specific_products" ? products.has(item.productId ?? "") : categories.has(item.categoryId ?? ""));
};

const isForSomeItems = (rule: TaxRuleLike) => rule.appliesTo === "specific_products" || rule.appliesTo === "categories";

const ruleMatches = (rule: TaxRuleLike, input: TaxInput, taxableAmount: number) => {
  if (!placeMatches(rule, input)) return false;
  if (taxableAmount < rule.minOrderAmount) return false;
  if (rule.maxOrderAmount && taxableAmount > rule.maxOrderAmount) return false;
  if (rule.customerTypes.length && !rule.customerTypes.includes(input.customerType)) return false;
  if (rule.paymentMethods.length && (!input.paymentMethod || !rule.paymentMethods.includes(input.paymentMethod))) return false;
  if (rule.shippingMethods.length && (!input.shippingMethod || !rule.shippingMethods.includes(input.shippingMethod))) return false;
  return !isForSomeItems(rule) || input.items.some(isChosenItem(rule));
};

const baseAmount = (rule: TaxRuleLike, input: TaxInput, taxableAmount: number) => {
  if (rule.appliesTo === "shipping") return input.shippingFee;
  if (!isForSomeItems(rule)) return taxableAmount;
  const chosen = input.items.filter(isChosenItem(rule)).reduce((sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1), 0);
  // These items carry their share of the discount, so nobody pays tax on money they did not spend.
  return input.subtotal > 0 ? (chosen * taxableAmount) / input.subtotal : 0;
};

/** Every tax and fee for one order. "inclusive" ones are already inside the prices, so they never raise the total. */
export const calculateTax = <Rule extends TaxRuleLike>(rules: Rule[], input: TaxInput) => {
  const taxableAmount = roundMoney(Math.max(input.subtotal - input.discountAmount, 0));
  let totalTax = 0;
  let totalFees = 0;
  let includedTax = 0;

  const lines = rules.filter((rule) => ruleMatches(rule, input, taxableAmount)).map((rule) => {
    const included = rule.priceMode === "inclusive";
    const base = baseAmount(rule, input, taxableAmount) + (rule.isCompound && rule.compoundOn.includes("previous_taxes") ? totalTax + totalFees : 0);
    const amount = roundMoney(
      rule.calculationType !== "percentage" ? rule.fixedAmount : included ? base - base / (1 + rule.rate / 100) : (base * rule.rate) / 100
    );
    if (included) includedTax = roundMoney(includedTax + amount);
    else if (rule.feeType === "fee") totalFees = roundMoney(totalFees + amount);
    else totalTax = roundMoney(totalTax + amount);

    const name = rule.label || rule.name;
    const label = rule.calculationType === "percentage" && !name.includes("%") ? `${name} (${rule.rate}%)` : name;
    return { rule, label, base: roundMoney(base), amount, included };
  }).filter((line) => line.amount > 0);

  return { taxableAmount, lines, totalTax, totalFees, includedTax, added: roundMoney(totalTax + totalFees) };
};
