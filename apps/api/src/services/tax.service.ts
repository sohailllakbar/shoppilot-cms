import type { QueryFilter, SortOrder } from "mongoose";
import { TaxCalculationLogModel } from "../models/taxCalculationLog.model.js";
import { TaxRuleModel, type TaxRule } from "../models/taxRule.model.js";
import { ApiError } from "../utils/api-error.js";
import { addressFormOf, isSameCountry, regionOn } from "../utils/address.js";
import { escapeRegex } from "../utils/search.js";
import { quoteDelivery } from "../utils/delivery.js";
import { roundMoney } from "../utils/money.js";
import { calculateTax, type TaxInput } from "../utils/tax.js";
import { getStoreCountry } from "./settings.service.js";
import { readDeliveryRules } from "./shipping.service.js";
import type {
  ActiveTaxRulesQuery,
  CalculateTaxInput,
  CreateTaxRuleInput,
  ListTaxRulesQuery,
  PreviewTaxInput,
  UpdateTaxRuleInput
} from "../validations/tax.validation.js";

const createSlug = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const normalize = (value?: string) => value?.trim().toLowerCase() ?? "";
const normalizeArray = (values: string[]) => [...new Set(values.map(normalize).filter(Boolean))];

const ensureSlugIsUnique = async (slug: string, ruleId?: string) => {
  const existingRule = await TaxRuleModel.exists({ ...(ruleId ? { _id: { $ne: ruleId } } : {}), slug });
  if (existingRule) throw new ApiError(409, "Tax rule slug already exists");
};

const prepareRulePayload = (input: CreateTaxRuleInput | UpdateTaxRuleInput) => ({
  ...input,
  ...(input.slug ? { slug: createSlug(input.slug) } : {}),
  ...(input.country ? { country: normalize(input.country) } : {}),
  ...(input.province ? { province: normalize(input.province) } : {}),
  ...(input.city ? { city: normalize(input.city) } : {}),
  ...(input.postalCodes ? { postalCodes: normalizeArray(input.postalCodes) } : {})
});

const isCurrentRule = () => {
  const now = new Date();
  return { $and: [{ $or: [{ startsAt: null }, { startsAt: { $lte: now } }] }, { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] }] };
};

const buildRuleFilter = (query: ListTaxRulesQuery): QueryFilter<TaxRule> => {
  const filter: QueryFilter<TaxRule> = {};
  if (query.ruleType) filter.ruleType = query.ruleType;
  if (query.feeType) filter.feeType = query.feeType;
  if (query.calculationType) filter.calculationType = query.calculationType;
  if (query.priceMode) filter.priceMode = query.priceMode;
  if (query.country) filter.country = normalize(query.country);
  if (query.province) filter.province = normalize(query.province);
  if (query.city) filter.city = normalize(query.city);
  if (query.appliesTo) filter.appliesTo = query.appliesTo;
  if (typeof query.isActive === "boolean") filter.isActive = query.isActive;
  if (typeof query.isDefault === "boolean") filter.isDefault = query.isDefault;
  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: searchPattern }, { slug: searchPattern }, { description: searchPattern }, { ruleType: searchPattern }, { label: searchPattern }, { country: searchPattern }, { province: searchPattern }, { city: searchPattern }, { notes: searchPattern }];
  }
  return filter;
};

const buildSort = (query: Pick<ListTaxRulesQuery, "sortBy" | "sortOrder">): Record<string, SortOrder> => ({
  [query.sortBy]: query.sortOrder === "asc" ? 1 : -1,
  sortOrder: 1,
  createdAt: -1
});

const getRulesSummary = async () => {
  const [total, active, inactive, taxRules, feeRules, defaultRules] = await Promise.all([
    TaxRuleModel.countDocuments(),
    TaxRuleModel.countDocuments({ isActive: true }),
    TaxRuleModel.countDocuments({ isActive: false }),
    TaxRuleModel.countDocuments({ feeType: "tax" }),
    TaxRuleModel.countDocuments({ feeType: "fee" }),
    TaxRuleModel.countDocuments({ isDefault: true })
  ]);
  return { total, active, inactive, taxRules, feeRules, defaultRules };
};

export const createTaxRule = async (input: CreateTaxRuleInput, userId: string) => {
  const slug = createSlug(input.slug ?? input.name);
  await ensureSlugIsUnique(slug);
  return TaxRuleModel.create({ ...prepareRulePayload(input), slug, taxType: input.calculationType, createdBy: userId, updatedBy: userId });
};

export const listTaxRules = async (query: ListTaxRulesQuery) => {
  const filter = buildRuleFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [rules, total, summary, country] = await Promise.all([
    TaxRuleModel.find(filter).sort(buildSort(query)).skip(skip).limit(query.limit),
    TaxRuleModel.countDocuments(filter),
    getRulesSummary(),
    getStoreCountry()
  ]);
  const { region } = addressFormOf(country);
  return { rules, /** The states a tax can be for, where the country of the shop has them. */ region: region?.choices ? { label: region.label, choices: region.choices } : null, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }, summary };
};

export const listActiveTaxRules = async (query: ActiveTaxRulesQuery) => {
  const filter: QueryFilter<TaxRule> = { isActive: true, ...isCurrentRule() };
  if (query.country) filter.country = { $in: ["", normalize(query.country)] };
  if (query.province) filter.province = { $in: ["", normalize(query.province)] };
  if (query.city) filter.city = { $in: ["", normalize(query.city)] };
  if (query.ruleType) filter.ruleType = query.ruleType;
  if (query.appliesTo) filter.appliesTo = query.appliesTo;
  const rules = await TaxRuleModel.find(filter).select(internalFields).sort({ priority: -1, sortOrder: 1, createdAt: -1 });
  return { rules };
};

export const getTaxRuleById = async (id: string) => {
  const rule = await TaxRuleModel.findById(id);
  if (!rule) throw new ApiError(404, "Tax rule not found");
  return rule;
};

export const updateTaxRule = async (id: string, input: UpdateTaxRuleInput, userId: string) => {
  const existing = await getTaxRuleById(id);
  if (input.slug) await ensureSlugIsUnique(createSlug(input.slug), id);
  const calculationType = input.calculationType ?? existing.calculationType;
  if (calculationType === "percentage" && typeof (input.rate ?? existing.rate) !== "number") throw new ApiError(400, "Rate is required for percentage calculation");
  if (calculationType === "fixed" && typeof (input.fixedAmount ?? existing.fixedAmount) !== "number") throw new ApiError(400, "Fixed amount is required for fixed calculation");
  const rule = await TaxRuleModel.findByIdAndUpdate(id, { ...prepareRulePayload(input), ...(input.calculationType ? { taxType: input.calculationType } : {}), updatedBy: userId }, { returnDocument: "after", runValidators: true });
  if (!rule) throw new ApiError(404, "Tax rule not found");
  return rule;
};

export const updateTaxRuleStatus = async (id: string, isActive: boolean, userId: string) => {
  const rule = await TaxRuleModel.findByIdAndUpdate(id, { isActive, updatedBy: userId }, { returnDocument: "after", runValidators: true });
  if (!rule) throw new ApiError(404, "Tax rule not found");
  return rule;
};

export const deleteTaxRule = async (id: string) => {
  const rule = await TaxRuleModel.findByIdAndDelete(id);
  if (!rule) throw new ApiError(404, "Tax rule not found");
};

/** What the store keeps to itself; the public tax addresses must not show it. */
const internalFields = "-notes -createdBy -updatedBy";

const readCurrentRules = () => TaxRuleModel.find({ isActive: true, ...isCurrentRule() }).select(internalFields).sort({ priority: -1, sortOrder: 1, createdAt: -1 }).lean();

export const calculateTaxAndFees = async (input: CalculateTaxInput, createdBy?: string | null) => {
  const tax = calculateTax(await readCurrentRules(), input);
  const result = {
    subtotal: roundMoney(input.subtotal),
    shippingFee: roundMoney(input.shippingFee),
    discountAmount: roundMoney(input.discountAmount),
    taxableAmount: tax.taxableAmount,
    totalTax: tax.totalTax,
    totalFees: tax.totalFees,
    includedTax: tax.includedTax,
    grandTotal: roundMoney(tax.taxableAmount + input.shippingFee + tax.added),
    currency: input.currency,
    appliedRules: tax.lines.map(({ rule }) => rule),
    breakdown: tax.lines.map(({ rule, base, amount }) => ({
      ruleId: rule._id,
      name: rule.name,
      label: rule.label,
      ruleType: rule.ruleType,
      feeType: rule.feeType,
      calculationType: rule.calculationType,
      priceMode: rule.priceMode,
      rate: rule.rate,
      fixedAmount: rule.fixedAmount,
      baseAmount: base,
      amount
    }))
  };
  // Only for signed-in staff: a public address must not let anybody fill the database.
  if (input.saveLog && createdBy) {
    await TaxCalculationLogModel.create({ ...input, ...result, country: normalize(input.country), province: normalize(input.province), city: normalize(input.city), createdBy });
  }
  return result;
};

const taxPaymentNames: Record<string, string> = { cash_on_delivery: "cod" };

type QuoteTaxInput = Pick<TaxInput, "subtotal" | "discountAmount" | "shippingFee" | "country" | "isAbroad" | "province" | "city" | "paymentMethod" | "items"> & { isEnabled: boolean; /** Paid and taken along: there is no address. */ isCounter?: boolean };

/** Whether a rule about one place can count for this parcel. Without a country it is about the one of the shop. */
const isAbout = (rule: Pick<TaxRule, "country">, { country, isAbroad }: Pick<QuoteTaxInput, "country" | "isAbroad">) => (rule.country ? isSameCountry(rule.country, country ?? "") : !isAbroad);

/** The taxes and charges for one checkout. Customers always see every line: a hidden charge would be a surprise. */
export const quoteTax = async ({ isEnabled, isCounter = false, paymentMethod, ...input }: QuoteTaxInput) => {
  const rules = isEnabled ? await readCurrentRules() : [];
  const byRegion = rules.filter((rule) => rule.province && isAbout(rule, input));
  const regions = new Set(byRegion.map((rule) => rule.province));
  // Who pays at the counter stands in the shop itself. With taxes for one state, that is the state of the shop.
  const province = isCounter && regions.size === 1 ? [...regions][0]! : input.province;
  const tax = calculateTax(rules, {
    ...input,
    province,
    customerType: "registered",
    shippingMethod: "standard",
    paymentMethod: paymentMethod && (taxPaymentNames[paymentMethod] ?? paymentMethod)
  });
  return {
    lines: tax.lines.map(({ rule, label, amount, included }) => ({ label, amount, included, isTax: rule.feeType !== "fee" })),
    added: tax.added,
    /** The checkout page asks again when one of these changes. */
    byRegion: byRegion.length > 0,
    /** What these taxes are called while nobody knows the state. They come on top once it is there. */
    waiting: province || isCounter ? [] : [...new Set(byRegion.map((rule) => rule.label || rule.name))],
    byCity: rules.some((rule) => Boolean(rule.city) && (!input.isAbroad || Boolean(rule.country))),
    byPayment: rules.some((rule) => rule.paymentMethods.length > 0)
  };
};

/** What a customer would pay, for the tester on the admin's Tax page. Works before tax is switched on. */
export const previewCheckoutTax = async ({ country, region, city, subtotal, paymentMethod }: PreviewTaxInput) => {
  const delivery = quoteDelivery({ ...(await readDeliveryRules()), country, city, subtotal });
  const tax = await quoteTax({ isEnabled: true, subtotal, discountAmount: 0, shippingFee: delivery.fee, country: delivery.country, isAbroad: delivery.isAbroad, province: regionOn(addressFormOf(delivery.country), region), city, paymentMethod, items: [] });
  return { subtotal, deliveryFee: delivery.fee, lines: tax.lines, waiting: tax.waiting, total: roundMoney(subtotal + delivery.fee + tax.added) };
};

export const getTaxSummary = async () => {
  const [summary, recentLogs] = await Promise.all([
    getRulesSummary(),
    TaxCalculationLogModel.find().sort({ createdAt: -1 }).limit(10)
  ]);
  return {
    summary: {
      totalRules: summary.total,
      activeRules: summary.active,
      inactiveRules: summary.inactive,
      taxRules: summary.taxRules,
      feeRules: summary.feeRules,
      defaultRules: summary.defaultRules
    },
    recentLogs
  };
};
