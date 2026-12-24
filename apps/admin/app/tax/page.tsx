"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { TaxAppliesTo, TaxCalculationResponse, TaxCustomerType, TaxFeeType, TaxListResponse, TaxPaymentMethod, TaxPriceMode, TaxRule, TaxRuleDetailResponse, TaxRulesSummary, TaxRuleType, TaxShippingMethod, TaxValueType } from "./types";

const ruleTypes: TaxRuleType[] = ["tax", "vat", "gst", "sales_tax", "service_fee", "platform_fee", "processing_fee", "environmental_fee", "other_fee"];
const valueTypes: TaxValueType[] = ["percentage", "fixed"];
const feeTypes: TaxFeeType[] = ["tax", "fee"];
const priceModes: TaxPriceMode[] = ["exclusive", "inclusive"];
const appliesToOptions: TaxAppliesTo[] = ["order", "shipping", "products", "specific_products", "categories", "payment_method", "customer_type"];
const customerTypes: TaxCustomerType[] = ["guest", "registered", "wholesale", "business", "tax_exempt", "other"];
const paymentMethods: TaxPaymentMethod[] = ["cod", "online", "card", "bank_transfer", "wallet", "other"];
const shippingMethods: TaxShippingMethod[] = ["standard", "express", "pickup", "other"];
const sortOptions = ["priority", "sortOrder", "name", "createdAt", "updatedAt"] as const;
const sortDirections = ["asc", "desc"] as const;

const emptySummary: TaxRulesSummary = { total: 0, active: 0, inactive: 0, taxRules: 0, feeRules: 0, defaultRules: 0 };
const emptyForm = {
  name: "",
  slug: "",
  description: "",
  ruleType: "gst" as TaxRuleType,
  feeType: "tax" as TaxFeeType,
  calculationType: "percentage" as TaxValueType,
  priceMode: "exclusive" as TaxPriceMode,
  rate: "0",
  fixedAmount: "0",
  country: "",
  province: "",
  city: "",
  postalCodes: "",
  appliesTo: "order" as TaxAppliesTo,
  productCategories: "",
  productIds: "",
  customerTypes: "",
  paymentMethods: "",
  shippingMethods: "",
  minOrderAmount: "0",
  maxOrderAmount: "",
  isCompound: false,
  compoundOn: "",
  priority: "0",
  isDefault: false,
  startsAt: "",
  endsAt: "",
  label: "",
  displayOnInvoice: true,
  displayOnCheckout: true,
  isActive: true,
  sortOrder: "0",
  notes: ""
};

type TaxForm = typeof emptyForm;
type SortBy = (typeof sortOptions)[number];
type SortDirection = (typeof sortDirections)[number];

const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const splitList = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);
const formatLabel = (value: string) => value.replaceAll("_", " ");
const formatMoney = (value: number, currency = "PKR") => `${currency} ${new Intl.NumberFormat("en-PK").format(value)}`;
const toDateInput = (value: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : "");

const formFromRule = (rule: TaxRule): TaxForm => ({
  name: rule.name,
  slug: rule.slug,
  description: rule.description,
  ruleType: rule.ruleType,
  feeType: rule.feeType,
  calculationType: rule.calculationType,
  priceMode: rule.priceMode,
  rate: String(rule.rate),
  fixedAmount: String(rule.fixedAmount),
  country: rule.country,
  province: rule.province,
  city: rule.city,
  postalCodes: rule.postalCodes.join(", "),
  appliesTo: rule.appliesTo,
  productCategories: rule.productCategories.join(", "),
  productIds: rule.productIds.join(", "),
  customerTypes: rule.customerTypes.join(", "),
  paymentMethods: rule.paymentMethods.join(", "),
  shippingMethods: rule.shippingMethods.join(", "),
  minOrderAmount: String(rule.minOrderAmount),
  maxOrderAmount: rule.maxOrderAmount === null ? "" : String(rule.maxOrderAmount),
  isCompound: rule.isCompound,
  compoundOn: rule.compoundOn.join(", "),
  priority: String(rule.priority),
  isDefault: rule.isDefault,
  startsAt: toDateInput(rule.startsAt),
  endsAt: toDateInput(rule.endsAt),
  label: rule.label,
  displayOnInvoice: rule.displayOnInvoice,
  displayOnCheckout: rule.displayOnCheckout,
  isActive: rule.isActive,
  sortOrder: String(rule.sortOrder),
  notes: rule.notes
});

const payloadFromForm = (form: TaxForm) => ({
  name: form.name,
  slug: form.slug || slugify(form.name),
  description: form.description,
  ruleType: form.ruleType,
  taxType: form.calculationType,
  feeType: form.feeType,
  calculationType: form.calculationType,
  priceMode: form.priceMode,
  rate: Number(form.rate),
  fixedAmount: Number(form.fixedAmount),
  country: form.country,
  province: form.province,
  city: form.city,
  postalCodes: splitList(form.postalCodes),
  appliesTo: form.appliesTo,
  productCategories: splitList(form.productCategories),
  productIds: splitList(form.productIds),
  customerTypes: splitList(form.customerTypes) as TaxCustomerType[],
  paymentMethods: splitList(form.paymentMethods) as TaxPaymentMethod[],
  shippingMethods: splitList(form.shippingMethods) as TaxShippingMethod[],
  minOrderAmount: Number(form.minOrderAmount),
  maxOrderAmount: form.maxOrderAmount ? Number(form.maxOrderAmount) : null,
  isCompound: form.isCompound,
  compoundOn: splitList(form.compoundOn),
  priority: Number(form.priority),
  isDefault: form.isDefault,
  startsAt: form.startsAt || null,
  endsAt: form.endsAt || null,
  label: form.label,
  displayOnInvoice: form.displayOnInvoice,
  displayOnCheckout: form.displayOnCheckout,
  isActive: form.isActive,
  sortOrder: Number(form.sortOrder),
  notes: form.notes
});

const validateForm = (form: TaxForm) => {
  const payload = payloadFromForm(form);
  if (!payload.name.trim()) return "Tax rule name is required.";
  if (!payload.slug.trim()) return "Tax rule slug is required.";
  if (payload.calculationType === "percentage" && (!Number.isFinite(payload.rate) || payload.rate < 0 || payload.rate > 100)) return "Percentage rate must be between 0 and 100.";
  if (payload.calculationType === "fixed" && (!Number.isFinite(payload.fixedAmount) || payload.fixedAmount < 0)) return "Fixed amount must be zero or greater.";
  if ([payload.minOrderAmount, payload.priority, payload.sortOrder].some((value) => !Number.isFinite(value))) return "Priority, sort order, and minimum order must be valid numbers.";
  if (payload.maxOrderAmount !== null && payload.maxOrderAmount < payload.minOrderAmount) return "Maximum order amount must be greater than minimum order amount.";
  if (payload.startsAt && payload.endsAt && new Date(payload.endsAt) < new Date(payload.startsAt)) return "End date must be after start date.";
  return "";
};

export default function TaxPage() {
  const [rules, setRules] = useState<TaxRule[]>([]);
  const [summary, setSummary] = useState<TaxRulesSummary>(emptySummary);
  const [selectedRule, setSelectedRule] = useState<TaxRule | null>(null);
  const [form, setForm] = useState<TaxForm>(emptyForm);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [search, setSearch] = useState("");
  const [ruleType, setRuleType] = useState("");
  const [feeType, setFeeType] = useState("");
  const [calculationType, setCalculationType] = useState("");
  const [priceMode, setPriceMode] = useState("");
  const [appliesTo, setAppliesTo] = useState("");
  const [isActive, setIsActive] = useState("");
  const [isDefault, setIsDefault] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("priority");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRules, setTotalRules] = useState(0);
  const [calcSubtotal, setCalcSubtotal] = useState("0");
  const [calcShipping, setCalcShipping] = useState("0");
  const [calcDiscount, setCalcDiscount] = useState("0");
  const [calcCity, setCalcCity] = useState("");
  const [calcPayment, setCalcPayment] = useState("");
  const [calcShippingMethod, setCalcShippingMethod] = useState("");
  const [calcResult, setCalcResult] = useState<TaxCalculationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10", sortBy, sortOrder });
    if (search.trim()) params.set("search", search.trim());
    if (ruleType) params.set("ruleType", ruleType);
    if (feeType) params.set("feeType", feeType);
    if (calculationType) params.set("calculationType", calculationType);
    if (priceMode) params.set("priceMode", priceMode);
    if (appliesTo) params.set("appliesTo", appliesTo);
    if (isActive) params.set("isActive", isActive);
    if (isDefault) params.set("isDefault", isDefault);
    if (country.trim()) params.set("country", country.trim());
    if (city.trim()) params.set("city", city.trim());
    return params.toString();
  }, [page, search, ruleType, feeType, calculationType, priceMode, appliesTo, isActive, isDefault, country, city, sortBy, sortOrder]);

  const loadRules = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<TaxListResponse>(`/api/tax/rules?${query}`);
      const loadedRules = response.data?.rules ?? [];
      setRules(loadedRules);
      setSummary(response.data?.summary ?? emptySummary);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalRules(response.data?.pagination.total ?? 0);
      if (selectedRule) {
        const refreshedRule = loadedRules.find((rule) => rule._id === selectedRule._id) ?? null;
        setSelectedRule(refreshedRule);
        if (refreshedRule) setForm(formFromRule(refreshedRule));
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load tax rules");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadRules();
  }, [query]);

  const updateForm = (field: keyof TaxForm, value: string | boolean) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && typeof value === "string" && !current.slug) next.slug = slugify(value);
      if (field === "slug" && typeof value === "string") next.slug = slugify(value);
      return next;
    });
  };

  const startCreate = () => {
    setMode("create");
    setSelectedRule(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  };

  const startEdit = (rule: TaxRule) => {
    setMode("edit");
    setSelectedRule(rule);
    setForm(formFromRule(rule));
    setMessage("");
    setError("");
  };

  const saveRule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    const validationError = validateForm(form);
    if (validationError) {
      setError(validationError);
      setIsSaving(false);
      return;
    }
    try {
      if (mode === "edit" && selectedRule) {
        const response = await apiFetch<TaxRuleDetailResponse>(`/api/tax/rules/${selectedRule._id}`, { method: "PATCH", body: JSON.stringify(payloadFromForm(form)) });
        setSelectedRule(response.data?.rule ?? null);
        setMessage("Tax rule updated successfully.");
      } else {
        await apiFetch<TaxRuleDetailResponse>("/api/tax/rules", { method: "POST", body: JSON.stringify(payloadFromForm(form)) });
        setForm(emptyForm);
        setMessage("Tax rule created successfully.");
      }
      await loadRules();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save tax rule");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (rule: TaxRule) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<TaxRuleDetailResponse>(`/api/tax/rules/${rule._id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: !rule.isActive }) });
      setMessage(`Tax rule ${rule.isActive ? "deactivated" : "activated"}.`);
      await loadRules();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update tax rule status");
    }
  };

  const deleteRule = async (rule: TaxRule) => {
    const confirmed = window.confirm(`Delete tax rule "${rule.name}"?`);
    if (!confirmed) return;
    setDeletingId(rule._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/tax/rules/${rule._id}`, { method: "DELETE" });
      if (selectedRule?._id === rule._id) startCreate();
      setMessage("Tax rule deleted successfully.");
      await loadRules();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete tax rule");
    } finally {
      setDeletingId("");
    }
  };

  const calculateTax = async () => {
    setIsCalculating(true);
    setError("");
    setCalcResult(null);
    try {
      const response = await apiFetch<TaxCalculationResponse>("/api/tax/calculate", {
        method: "POST",
        body: JSON.stringify({
          subtotal: Number(calcSubtotal),
          shippingFee: Number(calcShipping),
          discountAmount: Number(calcDiscount),
          currency: "PKR",
          city: calcCity,
          customerType: "guest",
          paymentMethod: calcPayment || undefined,
          shippingMethod: calcShippingMethod || undefined
        })
      });
      setCalcResult(response.data ?? null);
    } catch (calcError) {
      setError(calcError instanceof Error ? calcError.message : "Unable to calculate tax");
    } finally {
      setIsCalculating(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Tax</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Tax Rules</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Manage tax and fee rules, locations, checkout display, and calculation behavior.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-fit items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">Back to dashboard</Link>
          </section>

          <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
            <strong className="font-semibold">Checkout does not use these tax rules yet.</strong> Customers pay the delivery fee from{" "}
            <Link href="/settings#commerce" className="font-semibold underline underline-offset-4">Settings</Link>, and no tax is added to their order.
          </p>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
            <SummaryCard label="Total" value={String(summary.total)} />
            <SummaryCard label="Active" value={String(summary.active)} />
            <SummaryCard label="Inactive" value={String(summary.inactive)} />
            <SummaryCard label="Tax rules" value={String(summary.taxRules)} />
            <SummaryCard label="Fee rules" value={String(summary.feeRules)} />
            <SummaryCard label="Defaults" value={String(summary.defaultRules)} />
          </section>

          {message ? <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 px-4 py-3 text-sm font-semibold text-emerald-400">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold text-red-400">{error}</div> : null}

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_430px]">
            <div className="space-y-4">
              <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <Input label="Search" value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Rule, label, city..." />
                  <Select value={ruleType} onChange={(value) => { setRuleType(value); setPage(1); }} options={ruleTypes} label="All rule types" />
                  <Select value={feeType} onChange={(value) => { setFeeType(value); setPage(1); }} options={feeTypes} label="All fee types" />
                  <Select value={calculationType} onChange={(value) => { setCalculationType(value); setPage(1); }} options={valueTypes} label="Calculation" />
                  <Select value={priceMode} onChange={(value) => { setPriceMode(value); setPage(1); }} options={priceModes} label="Price mode" />
                  <Select value={appliesTo} onChange={(value) => { setAppliesTo(value); setPage(1); }} options={appliesToOptions} label="Applies to" />
                  <Select value={isActive} onChange={(value) => { setIsActive(value); setPage(1); }} options={["true", "false"]} label="Status" />
                  <Select value={isDefault} onChange={(value) => { setIsDefault(value); setPage(1); }} options={["true", "false"]} label="Default" />
                  <Input label="Country" value={country} onChange={(value) => { setCountry(value); setPage(1); }} />
                  <Input label="City" value={city} onChange={(value) => { setCity(value); setPage(1); }} />
                  <Select value={sortBy} onChange={(value) => setSortBy(value as SortBy)} options={sortOptions} label="Sort by" />
                  <Select value={sortOrder} onChange={(value) => setSortOrder(value as SortDirection)} options={sortDirections} label="Order" />
                </div>
              </section>

              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em] text-zinc-300">
                      <tr>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Rule</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Calculation</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Scope</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Visibility</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {isLoading ? (
                        <tr><td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>Loading tax rules...</td></tr>
                      ) : rules.length ? (
                        rules.map((rule) => (
                          <tr key={rule._id} className={`align-top transition hover:bg-zinc-900/70 ${selectedRule?._id === rule._id ? "bg-zinc-900/70" : ""}`}>
                            <td className="min-w-[260px] border-r border-zinc-800 px-4 py-4">
                              <p className="font-semibold text-white">{rule.name}</p>
                              <p className="mt-1 text-zinc-500">{rule.slug}</p>
                              <p className="mt-1 text-xs text-zinc-500">{rule.label || formatLabel(rule.ruleType)}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <p className="font-semibold text-white">{rule.calculationType === "percentage" ? `${rule.rate}%` : formatMoney(rule.fixedAmount)}</p>
                              <p className="mt-1 text-xs text-zinc-500 capitalize">{rule.feeType} / {rule.priceMode}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <p className="font-medium capitalize text-zinc-300">{formatLabel(rule.appliesTo)}</p>
                              <p className="mt-1 text-xs text-zinc-500">{[rule.city, rule.province, rule.country].filter(Boolean).join(", ") || "Global"}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <div className="flex flex-wrap gap-1.5">
                                {rule.displayOnCheckout ? <Badge label="Checkout" tone="blue" /> : null}
                                {rule.displayOnInvoice ? <Badge label="Invoice" tone="slate" /> : null}
                                {rule.isDefault ? <Badge label="Default" tone="amber" /> : null}
                              </div>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${rule.isActive ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}>{rule.isActive ? "Active" : "Inactive"}</span>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex w-36 flex-col gap-2">
                                <button type="button" onClick={() => startEdit(rule)} className="rounded-xl border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800">Edit</button>
                                <button type="button" onClick={() => void toggleStatus(rule)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900">{rule.isActive ? "Deactivate" : "Activate"}</button>
                                <button type="button" disabled={deletingId === rule._id} onClick={() => void deleteRule(rule)} className="rounded-xl border border-red-900/70 px-3 py-2 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:opacity-50">{deletingId === rule._id ? "Deleting..." : "Delete"}</button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>No tax rules found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col gap-4 border-t border-zinc-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-zinc-400">Page {page} of {totalPages}. Showing {rules.length} of {totalRules}.</p>
                  <div className="flex gap-2">
                    <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50">Previous</button>
                    <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50">Next</button>
                  </div>
                </div>
              </section>

              <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl">
                <div className="grid gap-3 lg:grid-cols-[120px_120px_120px_1fr_140px_140px_auto]">
                  <Input label="Subtotal" value={calcSubtotal} onChange={setCalcSubtotal} type="number" />
                  <Input label="Shipping" value={calcShipping} onChange={setCalcShipping} type="number" />
                  <Input label="Discount" value={calcDiscount} onChange={setCalcDiscount} type="number" />
                  <Input label="City" value={calcCity} onChange={setCalcCity} />
                  <Select value={calcPayment} onChange={setCalcPayment} options={paymentMethods} label="Payment" />
                  <Select value={calcShippingMethod} onChange={setCalcShippingMethod} options={shippingMethods} label="Shipping" />
                  <button type="button" disabled={isCalculating} onClick={() => void calculateTax()} className="mt-7 h-10 rounded-xl bg-emerald-500 px-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500 disabled:opacity-50">Calculate</button>
                </div>
                {calcResult ? (
                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
                    <Result label="Taxable" value={formatMoney(calcResult.taxableAmount, calcResult.currency)} />
                    <Result label="Tax" value={formatMoney(calcResult.totalTax, calcResult.currency)} />
                    <Result label="Fees" value={formatMoney(calcResult.totalFees, calcResult.currency)} />
                    <Result label="Grand total" value={formatMoney(calcResult.grandTotal, calcResult.currency)} />
                  </div>
                ) : null}
              </section>
            </div>

            <aside className="h-fit rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl xl:sticky xl:top-24">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">{mode === "edit" ? "Edit rule" : "Create rule"}</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">{mode === "edit" ? selectedRule?.name ?? "Selected rule" : "New tax rule"}</h2>
                </div>
                <button type="button" onClick={startCreate} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800">New</button>
              </div>
              <form className="mt-5 space-y-4" onSubmit={saveRule}>
                <Input label="Name" value={form.name} onChange={(value) => updateForm("name", value)} />
                <Input label="Slug" value={form.slug} onChange={(value) => updateForm("slug", value)} />
                <Textarea label="Description" value={form.description} onChange={(value) => updateForm("description", value)} rows={3} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select value={form.ruleType} onChange={(value) => updateForm("ruleType", value as TaxRuleType)} options={ruleTypes} label="Rule type" />
                  <Select value={form.feeType} onChange={(value) => updateForm("feeType", value as TaxFeeType)} options={feeTypes} label="Fee type" />
                  <Select value={form.calculationType} onChange={(value) => updateForm("calculationType", value as TaxValueType)} options={valueTypes} label="Calculation" />
                  <Select value={form.priceMode} onChange={(value) => updateForm("priceMode", value as TaxPriceMode)} options={priceModes} label="Price mode" />
                  <Input label="Rate percent" value={form.rate} onChange={(value) => updateForm("rate", value)} type="number" />
                  <Input label="Fixed amount" value={form.fixedAmount} onChange={(value) => updateForm("fixedAmount", value)} type="number" />
                </div>
                <Select value={form.appliesTo} onChange={(value) => updateForm("appliesTo", value as TaxAppliesTo)} options={appliesToOptions} label="Applies to" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Country" value={form.country} onChange={(value) => updateForm("country", value)} />
                  <Input label="Province" value={form.province} onChange={(value) => updateForm("province", value)} />
                  <Input label="City" value={form.city} onChange={(value) => updateForm("city", value)} />
                  <Input label="Postal codes" value={form.postalCodes} onChange={(value) => updateForm("postalCodes", value)} />
                </div>
                <Input label="Product category IDs, comma separated" value={form.productCategories} onChange={(value) => updateForm("productCategories", value)} />
                <Input label="Product IDs, comma separated" value={form.productIds} onChange={(value) => updateForm("productIds", value)} />
                <Input label="Customer types" value={form.customerTypes} onChange={(value) => updateForm("customerTypes", value)} placeholder={customerTypes.join(", ")} />
                <Input label="Payment methods" value={form.paymentMethods} onChange={(value) => updateForm("paymentMethods", value)} placeholder={paymentMethods.join(", ")} />
                <Input label="Shipping methods" value={form.shippingMethods} onChange={(value) => updateForm("shippingMethods", value)} placeholder={shippingMethods.join(", ")} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Min order" value={form.minOrderAmount} onChange={(value) => updateForm("minOrderAmount", value)} type="number" />
                  <Input label="Max order" value={form.maxOrderAmount} onChange={(value) => updateForm("maxOrderAmount", value)} type="number" />
                  <Input label="Priority" value={form.priority} onChange={(value) => updateForm("priority", value)} type="number" />
                  <Input label="Sort order" value={form.sortOrder} onChange={(value) => updateForm("sortOrder", value)} type="number" />
                  <Input label="Starts at" value={form.startsAt} onChange={(value) => updateForm("startsAt", value)} type="date" />
                  <Input label="Ends at" value={form.endsAt} onChange={(value) => updateForm("endsAt", value)} type="date" />
                </div>
                <Input label="Invoice/checkout label" value={form.label} onChange={(value) => updateForm("label", value)} />
                <Input label="Compound on" value={form.compoundOn} onChange={(value) => updateForm("compoundOn", value)} placeholder="previous_taxes" />
                <Textarea label="Notes" value={form.notes} onChange={(value) => updateForm("notes", value)} rows={3} />
                <div className="grid gap-2 sm:grid-cols-2">
                  <Checkbox label="Active" checked={form.isActive} onChange={(value) => updateForm("isActive", value)} />
                  <Checkbox label="Default" checked={form.isDefault} onChange={(value) => updateForm("isDefault", value)} />
                  <Checkbox label="Compound" checked={form.isCompound} onChange={(value) => updateForm("isCompound", value)} />
                  <Checkbox label="Checkout" checked={form.displayOnCheckout} onChange={(value) => updateForm("displayOnCheckout", value)} />
                  <Checkbox label="Invoice" checked={form.displayOnInvoice} onChange={(value) => updateForm("displayOnInvoice", value)} />
                </div>
                <button type="submit" disabled={isSaving} className="h-11 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500">{isSaving ? "Saving..." : mode === "edit" ? "Save tax rule" : "Create tax rule"}</button>
              </form>
            </aside>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl transition hover:border-zinc-700"><p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p><p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p></article>;
}

function Badge({ label, tone }: { label: string; tone: "amber" | "blue" | "slate" }) {
  const styles = { amber: "border-amber-500/40 bg-amber-500/10 text-amber-300", blue: "border-sky-500/40 bg-sky-500/10 text-sky-300", slate: "border-zinc-700 bg-zinc-800 text-zinc-300" };
  return <span className={`rounded-full border px-2 py-1 text-xs font-bold ${styles[tone]}`}>{label}</span>;
}

function Result({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3"><p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p><p className="mt-1 font-semibold text-white">{value}</p></div>;
}

function Select({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: readonly string[]; label: string }) {
  return <select value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"><option value="">{label}</option>{options.map((option) => <option key={option} value={option}>{formatLabel(option)}</option>)}</select>;
}

function Input({ label, value, onChange, type = "text", placeholder = "" }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span><input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" /></label>;
}

function Textarea({ label, value, onChange, rows }: { label: string; value: string; onChange: (value: string) => void; rows: number }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span><textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" /></label>;
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-200"><span className={`relative h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" /><span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${checked ? "translate-x-5" : ""}`} /></span><span>{label}</span></label>;
}
