import type { FilterQuery, SortOrder } from "mongoose";
import { TaxCalculationLogModel } from "../models/taxCalculationLog.model.js";
import { TaxRuleModel, type TaxRule } from "../models/taxRule.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  ActiveTaxRulesQuery,
  CalculateTaxInput,
  CreateTaxRuleInput,
  ListTaxRulesQuery,
  UpdateTaxRuleInput
} from "../validations/tax.validation.js";

export const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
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

const buildRuleFilter = (query: ListTaxRulesQuery): FilterQuery<TaxRule> => {
  const filter: FilterQuery<TaxRule> = {};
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
    const searchPattern = new RegExp(query.search, "i");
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
  const [rules, total, summary] = await Promise.all([
    TaxRuleModel.find(filter).sort(buildSort(query)).skip(skip).limit(query.limit),
    TaxRuleModel.countDocuments(filter),
    getRulesSummary()
  ]);
  return { rules, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }, summary };
};

export const listActiveTaxRules = async (query: ActiveTaxRulesQuery) => {
  const filter: FilterQuery<TaxRule> = { isActive: true, ...isCurrentRule() };
  if (query.country) filter.country = { $in: ["", normalize(query.country)] };
  if (query.province) filter.province = { $in: ["", normalize(query.province)] };
  if (query.city) filter.city = { $in: ["", normalize(query.city)] };
  if (query.ruleType) filter.ruleType = query.ruleType;
  if (query.appliesTo) filter.appliesTo = query.appliesTo;
  const rules = await TaxRuleModel.find(filter).sort({ priority: -1, sortOrder: 1, createdAt: -1 });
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
  const rule = await TaxRuleModel.findByIdAndUpdate(id, { ...prepareRulePayload(input), ...(input.calculationType ? { taxType: input.calculationType } : {}), updatedBy: userId }, { new: true, runValidators: true });
  if (!rule) throw new ApiError(404, "Tax rule not found");
  return rule;
};

export const updateTaxRuleStatus = async (id: string, isActive: boolean, userId: string) => {
  const rule = await TaxRuleModel.findByIdAndUpdate(id, { isActive, updatedBy: userId }, { new: true, runValidators: true });
  if (!rule) throw new ApiError(404, "Tax rule not found");
  return rule;
};

export const deleteTaxRule = async (id: string) => {
  const rule = await TaxRuleModel.findByIdAndDelete(id);
  if (!rule) throw new ApiError(404, "Tax rule not found");
};

const ruleMatches = (rule: TaxRule, input: CalculateTaxInput, taxableAmount: number) => {
  if (rule.country && rule.country !== normalize(input.country)) return false;
  if (rule.province && rule.province !== normalize(input.province)) return false;
  if (rule.city && rule.city !== normalize(input.city)) return false;
  if (taxableAmount < rule.minOrderAmount) return false;
  if (rule.maxOrderAmount && taxableAmount > rule.maxOrderAmount) return false;
  if (rule.customerTypes.length && !rule.customerTypes.includes(input.customerType)) return false;
  if (rule.paymentMethods.length && (!input.paymentMethod || !rule.paymentMethods.includes(input.paymentMethod))) return false;
  if (rule.shippingMethods.length && (!input.shippingMethod || !rule.shippingMethods.includes(input.shippingMethod))) return false;
  if (rule.appliesTo === "specific_products" && rule.productIds.length) {
    return input.items.some((item) => item.taxable && item.productId && rule.productIds.some((id) => id.toString() === item.productId));
  }
  if (rule.appliesTo === "categories" && rule.productCategories.length) {
    return input.items.some((item) => item.taxable && item.categoryId && rule.productCategories.some((id) => id.toString() === item.categoryId));
  }
  return true;
};

const getBaseAmount = (rule: TaxRule, input: CalculateTaxInput, taxableAmount: number) => {
  if (rule.appliesTo === "shipping") return input.shippingFee;
  if (rule.appliesTo === "specific_products") {
    const productIds = rule.productIds.map((id) => id.toString());
    return input.items.reduce((sum, item) => item.taxable && item.productId && productIds.includes(item.productId) ? sum + (item.price ?? 0) * (item.quantity ?? 1) : sum, 0);
  }
  if (rule.appliesTo === "categories") {
    const categoryIds = rule.productCategories.map((id) => id.toString());
    return input.items.reduce((sum, item) => item.taxable && item.categoryId && categoryIds.includes(item.categoryId) ? sum + (item.price ?? 0) * (item.quantity ?? 1) : sum, 0);
  }
  return taxableAmount;
};

export const findApplicableTaxRules = async (input: CalculateTaxInput) => {
  const nowFilter = isCurrentRule();
  const rules = await TaxRuleModel.find({ isActive: true, ...nowFilter }).sort({ priority: -1, sortOrder: 1, createdAt: -1 });
  const taxableAmount = Math.max(input.subtotal - input.discountAmount, 0);
  return rules.filter((rule) => ruleMatches(rule, input, taxableAmount));
};

export const calculateTaxAndFees = async (input: CalculateTaxInput, createdBy?: string | null) => {
  const taxableAmount = roundMoney(Math.max(input.subtotal - input.discountAmount, 0));
  const rules = await findApplicableTaxRules(input);
  let runningBase = taxableAmount;
  let totalTax = 0;
  let totalFees = 0;
  const breakdown = rules.map((rule) => {
    const baseBeforeCompound = getBaseAmount(rule, input, taxableAmount);
    const baseAmount = rule.isCompound && rule.compoundOn.includes("previous_taxes") ? baseBeforeCompound + totalTax + totalFees : baseBeforeCompound;
    const amount = roundMoney(rule.calculationType === "percentage"
      ? rule.priceMode === "inclusive"
        ? baseAmount - baseAmount / (1 + rule.rate / 100)
        : (baseAmount * rule.rate) / 100
      : rule.fixedAmount);
    if (rule.feeType === "tax") totalTax = roundMoney(totalTax + amount);
    else totalFees = roundMoney(totalFees + amount);
    runningBase = roundMoney(runningBase + amount);
    return {
      ruleId: rule._id,
      name: rule.name,
      label: rule.label,
      ruleType: rule.ruleType,
      feeType: rule.feeType,
      calculationType: rule.calculationType,
      priceMode: rule.priceMode,
      rate: rule.rate,
      fixedAmount: rule.fixedAmount,
      baseAmount: roundMoney(baseAmount),
      amount
    };
  });
  const result = {
    subtotal: roundMoney(input.subtotal),
    shippingFee: roundMoney(input.shippingFee),
    discountAmount: roundMoney(input.discountAmount),
    taxableAmount,
    totalTax: roundMoney(totalTax),
    totalFees: roundMoney(totalFees),
    grandTotal: roundMoney(taxableAmount + input.shippingFee + totalTax + totalFees),
    currency: input.currency,
    appliedRules: rules,
    breakdown
  };
  if (input.saveLog) {
    await TaxCalculationLogModel.create({ ...input, ...result, country: normalize(input.country), province: normalize(input.province), city: normalize(input.city), createdBy: createdBy ?? null });
  }
  return result;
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
