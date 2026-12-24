"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { ShippingAvailabilityResponse, ShippingCalculationResponse, ShippingSummary, ShippingZone, ShippingZoneDetailResponse, ShippingZoneListResponse } from "./types";

const sortOptions = ["sortOrder", "name", "baseShippingFee", "createdAt", "updatedAt"] as const;
const sortDirections = ["asc", "desc"] as const;

const emptySummary: ShippingSummary = {
  total: 0,
  active: 0,
  inactive: 0,
  codSupported: 0,
  expressSupported: 0
};

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  country: "Pakistan",
  province: "",
  cities: "",
  postalCodes: "",
  baseShippingFee: "0",
  freeShippingThreshold: "0",
  expressShippingFee: "0",
  estimatedDeliveryDays: "",
  minDeliveryDays: "0",
  maxDeliveryDays: "0",
  supportsCOD: true,
  supportsOnlinePayment: true,
  supportsExpressDelivery: false,
  expressDeliveryDays: "0",
  minOrderAmount: "0",
  maxOrderAmount: "",
  isActive: true,
  sortOrder: "0",
  courierPartner: "",
  notes: ""
};

type ShippingForm = typeof emptyForm;
type SortBy = (typeof sortOptions)[number];
type SortDirection = (typeof sortDirections)[number];

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
const toNumber = (value: string, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback;
};
const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ");
const formatDate = (value: string) => new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(new Date(value));
const formFromZone = (zone: ShippingZone): ShippingForm => ({
  name: zone.name,
  slug: zone.slug,
  description: zone.description,
  country: zone.country,
  province: zone.province,
  cities: zone.cities.join(", "),
  postalCodes: zone.postalCodes.join(", "),
  baseShippingFee: String(zone.baseShippingFee),
  freeShippingThreshold: String(zone.freeShippingThreshold),
  expressShippingFee: String(zone.expressShippingFee),
  estimatedDeliveryDays: zone.estimatedDeliveryDays,
  minDeliveryDays: String(zone.minDeliveryDays),
  maxDeliveryDays: String(zone.maxDeliveryDays),
  supportsCOD: zone.supportsCOD,
  supportsOnlinePayment: zone.supportsOnlinePayment,
  supportsExpressDelivery: zone.supportsExpressDelivery,
  expressDeliveryDays: String(zone.expressDeliveryDays),
  minOrderAmount: String(zone.minOrderAmount),
  maxOrderAmount: zone.maxOrderAmount === null ? "" : String(zone.maxOrderAmount),
  isActive: zone.isActive,
  sortOrder: String(zone.sortOrder),
  courierPartner: zone.courierPartner,
  notes: zone.notes
});
const payloadFromForm = (form: ShippingForm) => ({
  name: form.name.trim(),
  slug: form.slug || slugify(form.name),
  description: form.description.trim(),
  country: form.country.trim(),
  province: form.province.trim(),
  cities: splitList(form.cities),
  postalCodes: splitList(form.postalCodes),
  baseShippingFee: toNumber(form.baseShippingFee),
  freeShippingThreshold: toNumber(form.freeShippingThreshold),
  expressShippingFee: toNumber(form.expressShippingFee),
  estimatedDeliveryDays: form.estimatedDeliveryDays.trim(),
  minDeliveryDays: toNumber(form.minDeliveryDays),
  maxDeliveryDays: toNumber(form.maxDeliveryDays),
  supportsCOD: form.supportsCOD,
  supportsOnlinePayment: form.supportsOnlinePayment,
  supportsExpressDelivery: form.supportsExpressDelivery,
  expressDeliveryDays: toNumber(form.expressDeliveryDays),
  minOrderAmount: toNumber(form.minOrderAmount),
  maxOrderAmount: form.maxOrderAmount ? toNumber(form.maxOrderAmount) : null,
  isActive: form.isActive,
  sortOrder: toNumber(form.sortOrder),
  courierPartner: form.courierPartner.trim(),
  notes: form.notes.trim()
});
const validateForm = (form: ShippingForm) => {
  const payload = payloadFromForm(form);
  if (!payload.name.trim()) return "Shipping zone name is required.";
  if (!payload.slug.trim()) return "Shipping zone slug is required.";
  if (!payload.cities.length) return "At least one city is required.";
  if ([payload.baseShippingFee, payload.freeShippingThreshold, payload.expressShippingFee, payload.minDeliveryDays, payload.maxDeliveryDays, payload.expressDeliveryDays, payload.minOrderAmount, payload.sortOrder].some((value) => !Number.isFinite(value) || value < 0)) return "Numeric shipping fields must be zero or greater.";
  if (payload.maxOrderAmount !== null && (!Number.isFinite(payload.maxOrderAmount) || payload.maxOrderAmount < payload.minOrderAmount)) return "Maximum order amount must be greater than minimum order amount.";
  if (payload.maxDeliveryDays < payload.minDeliveryDays) return "Maximum delivery days must be greater than minimum delivery days.";
  if (payload.supportsExpressDelivery && !payload.expressDeliveryDays) return "Express delivery days are required when express delivery is supported.";
  return "";
};

export default function ShippingPage() {
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [summary, setSummary] = useState<ShippingSummary>(emptySummary);
  const [selectedZone, setSelectedZone] = useState<ShippingZone | null>(null);
  const [form, setForm] = useState<ShippingForm>(emptyForm);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [isActive, setIsActive] = useState("");
  const [supportsCOD, setSupportsCOD] = useState("");
  const [supportsExpressDelivery, setSupportsExpressDelivery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("sortOrder");
  const [sortOrder, setSortOrder] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalZones, setTotalZones] = useState(0);
  const [availabilityCity, setAvailabilityCity] = useState("");
  const [availabilityResult, setAvailabilityResult] = useState<ShippingAvailabilityResponse | null>(null);
  const [calcSubtotal, setCalcSubtotal] = useState("0");
  const [calcPaymentMethod, setCalcPaymentMethod] = useState<"cod" | "online">("cod");
  const [calcDeliveryType, setCalcDeliveryType] = useState<"standard" | "express">("standard");
  const [calculationResult, setCalculationResult] = useState<ShippingCalculationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10", sortBy, sortOrder });
    if (search.trim()) params.set("search", search.trim());
    if (country.trim()) params.set("country", country.trim());
    if (province.trim()) params.set("province", province.trim());
    if (city.trim()) params.set("city", city.trim());
    if (isActive) params.set("isActive", isActive);
    if (supportsCOD) params.set("supportsCOD", supportsCOD);
    if (supportsExpressDelivery) params.set("supportsExpressDelivery", supportsExpressDelivery);
    return params.toString();
  }, [page, search, country, province, city, isActive, supportsCOD, supportsExpressDelivery, sortBy, sortOrder]);

  const loadZones = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<ShippingZoneListResponse>(`/api/shipping/zones?${query}`);
      const loadedZones = response.data?.zones ?? [];
      setZones(loadedZones);
      setSummary(response.data?.summary ?? emptySummary);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalZones(response.data?.pagination.total ?? 0);
      if (selectedZone) {
        const refreshedZone = loadedZones.find((zone) => zone._id === selectedZone._id) ?? null;
        setSelectedZone(refreshedZone);
        if (refreshedZone) setForm(formFromZone(refreshedZone));
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load shipping zones");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadZones();
  }, [query]);

  const updateForm = (field: keyof ShippingForm, value: string | boolean) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && typeof value === "string" && !current.slug) next.slug = slugify(value);
      if (field === "slug" && typeof value === "string") next.slug = slugify(value);
      return next;
    });
  };

  const startCreate = () => {
    setMode("create");
    setSelectedZone(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  };

  const startEdit = (zone: ShippingZone) => {
    setMode("edit");
    setSelectedZone(zone);
    setForm(formFromZone(zone));
    setMessage("");
    setError("");
  };

  const saveZone = async (event: FormEvent<HTMLFormElement>) => {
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
      const payload = payloadFromForm(form);
      if (mode === "edit" && selectedZone) {
        const response = await apiFetch<ShippingZoneDetailResponse>(`/api/shipping/zones/${selectedZone._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
        setSelectedZone(response.data?.zone ?? null);
        setMessage("Shipping zone updated successfully.");
      } else {
        await apiFetch<ShippingZoneDetailResponse>("/api/shipping/zones", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setForm(emptyForm);
        setMessage("Shipping zone created successfully.");
      }
      await loadZones();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save shipping zone");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (zone: ShippingZone) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<ShippingZoneDetailResponse>(`/api/shipping/zones/${zone._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !zone.isActive })
      });
      setMessage(`Shipping zone ${zone.isActive ? "deactivated" : "activated"}.`);
      await loadZones();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update shipping zone status");
    }
  };

  const deleteZone = async (zone: ShippingZone) => {
    const confirmed = window.confirm(`Delete shipping zone "${zone.name}"?`);
    if (!confirmed) return;

    setDeletingId(zone._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/shipping/zones/${zone._id}`, { method: "DELETE" });
      if (selectedZone?._id === zone._id) startCreate();
      setMessage("Shipping zone deleted successfully.");
      await loadZones();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete shipping zone");
    } finally {
      setDeletingId("");
    }
  };

  const checkAvailability = async () => {
    if (!availabilityCity.trim()) return;
    setIsChecking(true);
    setError("");
    setAvailabilityResult(null);
    try {
      const response = await apiFetch<ShippingAvailabilityResponse>("/api/shipping/check-availability", {
        method: "POST",
        body: JSON.stringify({ city: availabilityCity.trim(), country: "Pakistan" })
      });
      setAvailabilityResult(response.data ?? null);
    } catch (checkError) {
      setError(checkError instanceof Error ? checkError.message : "Unable to check shipping availability");
    } finally {
      setIsChecking(false);
    }
  };

  const calculateShipping = async () => {
    if (!availabilityCity.trim()) return;
    const subtotal = toNumber(calcSubtotal);
    setIsChecking(true);
    setError("");
    setCalculationResult(null);
    try {
      const response = await apiFetch<ShippingCalculationResponse>("/api/shipping/calculate", {
        method: "POST",
        body: JSON.stringify({
          city: availabilityCity.trim(),
          country: "Pakistan",
          subtotal,
          paymentMethod: calcPaymentMethod,
          deliveryType: calcDeliveryType
        })
      });
      setCalculationResult(response.data ?? null);
    } catch (calcError) {
      setError(calcError instanceof Error ? calcError.message : "Unable to calculate shipping fee");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Shipping</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Shipping Zones</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Manage delivery coverage, fees, payment support, and express shipping rules.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-fit items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
              Back to dashboard
            </Link>
          </section>

          <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
            <strong className="font-semibold">Checkout does not use these zones yet.</strong> Customers pay the delivery fee from{" "}
            <Link href="/settings#commerce" className="font-semibold underline underline-offset-4">Settings</Link>, wherever they live.
          </p>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <SummaryCard label="Total zones" value={String(summary.total)} />
            <SummaryCard label="Active" value={String(summary.active)} />
            <SummaryCard label="Inactive" value={String(summary.inactive)} />
            <SummaryCard label="COD zones" value={String(summary.codSupported)} />
            <SummaryCard label="Express zones" value={String(summary.expressSupported)} />
          </section>

          {message ? <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 px-4 py-3 text-sm font-semibold text-emerald-400">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold text-red-400">{error}</div> : null}

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div className="space-y-4">
              <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <Input label="Search" value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Zone, city, courier..." />
                  <Input label="City" value={city} onChange={(value) => { setCity(value); setPage(1); }} />
                  <Input label="Province" value={province} onChange={(value) => { setProvince(value); setPage(1); }} />
                  <Input label="Country" value={country} onChange={(value) => { setCountry(value); setPage(1); }} />
                  <Select value={isActive} onChange={(value) => { setIsActive(value); setPage(1); }} options={["true", "false"]} label="All status" />
                  <Select value={supportsCOD} onChange={(value) => { setSupportsCOD(value); setPage(1); }} options={["true", "false"]} label="COD support" />
                  <Select value={supportsExpressDelivery} onChange={(value) => { setSupportsExpressDelivery(value); setPage(1); }} options={["true", "false"]} label="Express support" />
                  <div className="grid grid-cols-2 gap-2">
                    <Select value={sortBy} onChange={(value) => setSortBy(value as SortBy)} options={sortOptions} label="Sort by" />
                    <Select value={sortOrder} onChange={(value) => setSortOrder(value as SortDirection)} options={sortDirections} label="Order" />
                  </div>
                </div>
              </section>

              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em] text-zinc-300">
                      <tr>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Zone</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Coverage</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Fees</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Rules</th>
                        <th className="border-r border-zinc-700 px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {isLoading ? (
                        <tr>
                          <td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>Loading shipping zones...</td>
                        </tr>
                      ) : zones.length ? (
                        zones.map((zone) => (
                          <tr key={zone._id} className={`align-top transition hover:bg-zinc-900/70 ${selectedZone?._id === zone._id ? "bg-zinc-900/70" : ""}`}>
                            <td className="min-w-[260px] border-r border-zinc-800 px-4 py-4">
                              <p className="font-semibold text-white">{zone.name}</p>
                              <p className="mt-1 text-zinc-500">{zone.slug}</p>
                              <p className="mt-1 text-xs text-zinc-500">Updated {formatDate(zone.updatedAt)}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <p className="font-medium text-zinc-300">{zone.province || zone.country}</p>
                              <p className="mt-1 max-w-xs text-zinc-500">{zone.cities.join(", ")}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <p className="font-semibold text-white">{formatMoney(zone.baseShippingFee)}</p>
                              <p className="mt-1 text-xs text-zinc-500">Free at {formatMoney(zone.freeShippingThreshold)}</p>
                              <p className="mt-1 text-xs text-zinc-500">Express {formatMoney(zone.expressShippingFee)}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <div className="flex flex-wrap gap-1.5">
                                {zone.supportsCOD ? <Badge label="COD" tone="blue" /> : null}
                                {zone.supportsOnlinePayment ? <Badge label="Online" tone="slate" /> : null}
                                {zone.supportsExpressDelivery ? <Badge label="Express" tone="amber" /> : null}
                              </div>
                              <p className="mt-2 text-xs text-zinc-500">{zone.estimatedDeliveryDays || `${zone.minDeliveryDays}-${zone.maxDeliveryDays} days`}</p>
                            </td>
                            <td className="border-r border-zinc-800 px-4 py-4">
                              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${zone.isActive ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}>
                                {zone.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex w-36 flex-col gap-2">
                                <button type="button" onClick={() => startEdit(zone)} className="rounded-xl border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800">Edit</button>
                                <button type="button" onClick={() => void toggleStatus(zone)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900">
                                  {zone.isActive ? "Deactivate" : "Activate"}
                                </button>
                                <button type="button" disabled={deletingId === zone._id} onClick={() => void deleteZone(zone)} className="rounded-xl border border-red-900/70 px-3 py-2 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50">
                                  {deletingId === zone._id ? "Deleting..." : "Delete"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td className="px-4 py-20 text-center text-zinc-400" colSpan={6}>No shipping zones found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col gap-4 border-t border-zinc-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-zinc-400">Page {page} of {totalPages}. Showing {zones.length} of {totalZones}.</p>
                  <div className="flex gap-2">
                    <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">Previous</button>
                    <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50">Next</button>
                  </div>
                </div>
              </section>

              <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-2xl">
                <div className="grid gap-3 lg:grid-cols-[1fr_140px_140px_140px_auto_auto]">
                  <Input label="Test city" value={availabilityCity} onChange={setAvailabilityCity} placeholder="lahore" />
                  <Input label="Subtotal" value={calcSubtotal} onChange={setCalcSubtotal} type="number" />
                  <Select value={calcPaymentMethod} onChange={(value) => setCalcPaymentMethod(value as "cod" | "online")} options={["cod", "online"]} label="Payment" />
                  <Select value={calcDeliveryType} onChange={(value) => setCalcDeliveryType(value as "standard" | "express")} options={["standard", "express"]} label="Delivery" />
                  <button type="button" disabled={isChecking || !availabilityCity.trim()} onClick={() => void checkAvailability()} className="mt-7 h-10 rounded-xl border border-zinc-700 px-3 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50">Check</button>
                  <button type="button" disabled={isChecking || !availabilityCity.trim()} onClick={() => void calculateShipping()} className="mt-7 h-10 rounded-xl bg-emerald-500 px-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500 disabled:opacity-50">Calculate</button>
                </div>
                {availabilityResult ? <p className="mt-3 text-sm font-semibold text-zinc-300">Availability: {availabilityResult.available ? `Available in ${availabilityResult.zone?.name ?? "zone"}` : "Not available"}</p> : null}
                {calculationResult ? <p className="mt-2 text-sm font-semibold text-zinc-300">Shipping fee: {formatMoney(calculationResult.shippingFee)} {calculationResult.isFreeShipping ? "(free shipping applied)" : ""}</p> : null}
              </section>
            </div>

            <aside className="h-fit rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl xl:sticky xl:top-24">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">{mode === "edit" ? "Edit zone" : "Create zone"}</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">{mode === "edit" ? selectedZone?.name ?? "Selected zone" : "New shipping zone"}</h2>
                </div>
                <button type="button" onClick={startCreate} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800">New</button>
              </div>
              <form className="mt-5 space-y-4" onSubmit={saveZone}>
                <Input label="Name" value={form.name} onChange={(value) => updateForm("name", value)} />
                <Input label="Slug" value={form.slug} onChange={(value) => updateForm("slug", value)} />
                <Textarea label="Description" value={form.description} onChange={(value) => updateForm("description", value)} rows={3} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Country" value={form.country} onChange={(value) => updateForm("country", value)} />
                  <Input label="Province" value={form.province} onChange={(value) => updateForm("province", value)} />
                </div>
                <Input label="Cities, comma separated" value={form.cities} onChange={(value) => updateForm("cities", value)} />
                <Input label="Postal codes, comma separated" value={form.postalCodes} onChange={(value) => updateForm("postalCodes", value)} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Base fee" value={form.baseShippingFee} onChange={(value) => updateForm("baseShippingFee", value)} type="number" />
                  <Input label="Free threshold" value={form.freeShippingThreshold} onChange={(value) => updateForm("freeShippingThreshold", value)} type="number" />
                  <Input label="Express fee" value={form.expressShippingFee} onChange={(value) => updateForm("expressShippingFee", value)} type="number" />
                  <Input label="Sort order" value={form.sortOrder} onChange={(value) => updateForm("sortOrder", value)} type="number" />
                  <Input label="Min days" value={form.minDeliveryDays} onChange={(value) => updateForm("minDeliveryDays", value)} type="number" />
                  <Input label="Max days" value={form.maxDeliveryDays} onChange={(value) => updateForm("maxDeliveryDays", value)} type="number" />
                  <Input label="Express days" value={form.expressDeliveryDays} onChange={(value) => updateForm("expressDeliveryDays", value)} type="number" />
                  <Input label="Min order" value={form.minOrderAmount} onChange={(value) => updateForm("minOrderAmount", value)} type="number" />
                </div>
                <Input label="Max order" value={form.maxOrderAmount} onChange={(value) => updateForm("maxOrderAmount", value)} type="number" />
                <Input label="Estimated delivery text" value={form.estimatedDeliveryDays} onChange={(value) => updateForm("estimatedDeliveryDays", value)} placeholder="2-4 business days" />
                <Input label="Courier partner" value={form.courierPartner} onChange={(value) => updateForm("courierPartner", value)} />
                <Textarea label="Notes" value={form.notes} onChange={(value) => updateForm("notes", value)} rows={3} />
                <div className="grid gap-2 sm:grid-cols-2">
                  <Checkbox label="Active" checked={form.isActive} onChange={(value) => updateForm("isActive", value)} />
                  <Checkbox label="COD" checked={form.supportsCOD} onChange={(value) => updateForm("supportsCOD", value)} />
                  <Checkbox label="Online payment" checked={form.supportsOnlinePayment} onChange={(value) => updateForm("supportsOnlinePayment", value)} />
                  <Checkbox label="Express" checked={form.supportsExpressDelivery} onChange={(value) => updateForm("supportsExpressDelivery", value)} />
                </div>
                <button type="submit" disabled={isSaving} className="h-11 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500">
                  {isSaving ? "Saving..." : mode === "edit" ? "Save shipping zone" : "Create shipping zone"}
                </button>
              </form>
            </aside>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl transition hover:border-zinc-700">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Badge({ label, tone }: { label: string; tone: "amber" | "blue" | "slate" }) {
  const styles = {
    amber: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    blue: "border-sky-500/40 bg-sky-500/10 text-sky-300",
    slate: "border-zinc-700 bg-zinc-800 text-zinc-300"
  };
  return <span className={`rounded-full border px-2 py-1 text-xs font-bold ${styles[tone]}`}>{label}</span>;
}

function Select({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: readonly string[]; label: string }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20">
      <option value="">{label}</option>
      {options.map((option) => (
        <option key={option} value={option}>{formatLabel(option)}</option>
      ))}
    </select>
  );
}

function Input({ label, value, onChange, type = "text", placeholder = "" }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

function Textarea({ label, value, onChange, rows }: { label: string; value: string; onChange: (value: string) => void; rows: number }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-200">
      <span className={`relative h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${checked ? "translate-x-5" : ""}`} />
      </span>
      <span>{label}</span>
    </label>
  );
}
