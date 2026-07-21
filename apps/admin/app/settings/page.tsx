"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { SettingsResponse, StoreSettings } from "./types";

const emptySettingsForm = {
  storeName: "",
  storeTagline: "",
  storeDescription: "",
  storeEmail: "",
  storePhone: "",
  storeAddress: "",
  supportEmail: "",
  logo: "",
  favicon: "",
  announcementBarEnabled: true,
  announcementText: "",
  announcementLinkLabel: "",
  announcementLinkUrl: "",
  primaryColor: "#111827",
  secondaryColor: "#f59e0b",
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
  ogImage: "",
  facebook: "",
  instagram: "",
  twitter: "",
  linkedin: "",
  youtube: "",
  tiktok: "",
  whatsapp: "",
  currency: "PKR",
  currencySymbol: "Rs",
  country: "",
  timezone: "",
  language: "en",
  deliveryFee: "0",
  freeDeliveryThreshold: "0",
  taxRate: "0",
  cashOnDeliveryEnabled: true,
  onlinePaymentEnabled: false,
  bankTransferEnabled: false,
  maintenanceMode: false,
  maintenanceMessage: "",
  isStoreActive: true,
  copyrightText: "",
  privacyPolicyUrl: "",
  termsAndConditionsUrl: "",
  returnPolicyUrl: ""
};

type SettingsForm = typeof emptySettingsForm;

const emptySocialLinks = {
  facebook: "",
  instagram: "",
  twitter: "",
  linkedin: "",
  youtube: "",
  tiktok: "",
  whatsapp: ""
};

const splitKeywords = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const toNumber = (value: string, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback;
};

const toTaxRate = (value: string) => Math.min(100, toNumber(value));

const formatUpdatedAt = (value?: string | null) => {
  if (!value) return "Settings are ready to save.";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Last updated date is unavailable.";
  return `Last updated ${date.toLocaleString()}`;
};

const toForm = (settings: StoreSettings | null): SettingsForm => ({
  storeName: settings?.storeName ?? "",
  storeTagline: settings?.storeTagline ?? "",
  storeDescription: settings?.storeDescription ?? "",
  storeEmail: settings?.storeEmail ?? "",
  storePhone: settings?.storePhone ?? "",
  storeAddress: settings?.storeAddress ?? "",
  supportEmail: settings?.supportEmail ?? "",
  logo: settings?.logo ?? "",
  favicon: settings?.favicon ?? "",
  announcementBarEnabled: settings?.announcementBarEnabled ?? true,
  announcementText: settings?.announcementText ?? "",
  announcementLinkLabel: settings?.announcementLinkLabel ?? "",
  announcementLinkUrl: settings?.announcementLinkUrl ?? "",
  primaryColor: settings?.primaryColor ?? "#111827",
  secondaryColor: settings?.secondaryColor ?? "#f59e0b",
  metaTitle: settings?.metaTitle ?? "",
  metaDescription: settings?.metaDescription ?? "",
  metaKeywords: Array.isArray(settings?.metaKeywords) ? settings.metaKeywords.join(", ") : "",
  ogImage: settings?.ogImage ?? "",
  facebook: settings?.socialLinks?.facebook ?? "",
  instagram: settings?.socialLinks?.instagram ?? "",
  twitter: settings?.socialLinks?.twitter ?? "",
  linkedin: settings?.socialLinks?.linkedin ?? "",
  youtube: settings?.socialLinks?.youtube ?? "",
  tiktok: settings?.socialLinks?.tiktok ?? "",
  whatsapp: settings?.socialLinks?.whatsapp ?? "",
  currency: settings?.currency ?? "PKR",
  currencySymbol: settings?.currencySymbol ?? "Rs",
  country: settings?.country ?? "",
  timezone: settings?.timezone ?? "",
  language: settings?.language ?? "en",
  deliveryFee: String(settings?.deliveryFee ?? 0),
  freeDeliveryThreshold: String(settings?.freeDeliveryThreshold ?? 0),
  taxRate: String(settings?.taxRate ?? 0),
  cashOnDeliveryEnabled: settings?.cashOnDeliveryEnabled ?? true,
  onlinePaymentEnabled: settings?.onlinePaymentEnabled ?? false,
  bankTransferEnabled: settings?.bankTransferEnabled ?? false,
  maintenanceMode: settings?.maintenanceMode ?? false,
  maintenanceMessage: settings?.maintenanceMessage ?? "",
  isStoreActive: settings?.isStoreActive ?? true,
  copyrightText: settings?.copyrightText ?? "",
  privacyPolicyUrl: settings?.privacyPolicyUrl ?? "",
  termsAndConditionsUrl: settings?.termsAndConditionsUrl ?? "",
  returnPolicyUrl: settings?.returnPolicyUrl ?? ""
});

const toSettingsPayload = (form: SettingsForm) => ({
  storeName: form.storeName.trim(),
  storeTagline: form.storeTagline.trim(),
  storeDescription: form.storeDescription.trim(),
  storeEmail: form.storeEmail.trim(),
  storePhone: form.storePhone.trim(),
  storeAddress: form.storeAddress.trim(),
  supportEmail: form.supportEmail.trim(),
  logo: form.logo.trim(),
  favicon: form.favicon.trim(),
  announcementBarEnabled: form.announcementBarEnabled,
  announcementText: form.announcementText.trim(),
  announcementLinkLabel: form.announcementLinkLabel.trim(),
  announcementLinkUrl: form.announcementLinkUrl.trim(),
  primaryColor: form.primaryColor,
  secondaryColor: form.secondaryColor,
  metaTitle: form.metaTitle.trim(),
  metaDescription: form.metaDescription.trim(),
  metaKeywords: splitKeywords(form.metaKeywords),
  ogImage: form.ogImage.trim(),
  socialLinks: {
    ...emptySocialLinks,
    facebook: form.facebook.trim(),
    instagram: form.instagram.trim(),
    twitter: form.twitter.trim(),
    linkedin: form.linkedin.trim(),
    youtube: form.youtube.trim(),
    tiktok: form.tiktok.trim(),
    whatsapp: form.whatsapp.trim()
  },
  currency: form.currency.trim().toUpperCase(),
  currencySymbol: form.currencySymbol.trim(),
  country: form.country.trim(),
  timezone: form.timezone.trim(),
  language: form.language.trim(),
  deliveryFee: toNumber(form.deliveryFee),
  freeDeliveryThreshold: toNumber(form.freeDeliveryThreshold),
  taxRate: toTaxRate(form.taxRate),
  cashOnDeliveryEnabled: form.cashOnDeliveryEnabled,
  onlinePaymentEnabled: form.onlinePaymentEnabled,
  bankTransferEnabled: form.bankTransferEnabled,
  maintenanceMode: form.maintenanceMode,
  maintenanceMessage: form.maintenanceMessage.trim(),
  isStoreActive: form.isStoreActive,
  copyrightText: form.copyrightText.trim(),
  privacyPolicyUrl: form.privacyPolicyUrl.trim(),
  termsAndConditionsUrl: form.termsAndConditionsUrl.trim(),
  returnPolicyUrl: form.returnPolicyUrl.trim()
});

export default function SettingsPage() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [form, setForm] = useState<SettingsForm>(emptySettingsForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const isDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(toForm(settings)), [form, settings]);

  const syncSettings = (loadedSettings: StoreSettings | null) => {
    setSettings(loadedSettings);
    setForm(toForm(loadedSettings));
  };

  const loadSettings = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<SettingsResponse>("/api/settings");
      syncSettings(response.data?.settings ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load store settings");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const updateForm = (field: keyof SettingsForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<SettingsResponse>("/api/settings", {
        method: "PATCH",
        body: JSON.stringify(toSettingsPayload(form))
      });
      syncSettings(response.data?.settings ?? null);
      setMessage("Store settings updated successfully.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update store settings");
    } finally {
      setIsSaving(false);
    }
  };

  const resetSettings = async () => {
    const confirmed = window.confirm("Reset store settings to ShopPilot defaults?");
    if (!confirmed) return;

    setIsResetting(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<SettingsResponse>("/api/settings/reset", { method: "POST" });
      syncSettings(response.data?.settings ?? null);
      setMessage("Store settings reset successfully.");
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Unable to reset store settings");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#09090b_0%,#18181b_100%)] shadow-2xl">
            <div className="flex flex-col gap-5 p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">Settings</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Store Settings</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Manage white-label identity, contact, branding, SEO, and commerce defaults.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:flex xl:flex-wrap xl:items-center xl:justify-end">
              <span className={`inline-flex h-10 items-center justify-center rounded-2xl border px-3 text-xs font-bold ${isDirty ? "border-amber-500/30 bg-amber-500/10 text-amber-300" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"}`}>
                {isDirty ? "Unsaved changes" : "Saved"}
              </span>
              <Link href="/dashboard" className="inline-flex h-10 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900/80 px-3 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800">
                Dashboard
              </Link>
              <button
                type="button"
                disabled={isResetting || isSaving}
                onClick={resetSettings}
                className="h-10 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 text-sm font-semibold text-red-300 transition hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isResetting ? "Resetting..." : "Reset defaults"}
              </button>
              <button
                type="submit"
                form="store-settings-form"
                disabled={isSaving || isResetting || !isDirty}
                className="h-10 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
              >
                {isSaving ? "Saving..." : "Save changes"}
              </button>
            </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Store" value={form.storeName || "Not set"} />
            <SummaryCard label="Currency" value={`${form.currencySymbol} ${form.currency}`} />
            <SummaryCard label="Delivery fee" value={`${form.currencySymbol} ${form.deliveryFee}`} />
            <SummaryCard label="Status" value={form.isStoreActive ? "Active" : "Inactive"} />
          </section>

          {isLoading ? <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm text-zinc-500 shadow-xl">Loading settings...</div> : null}
          {error ? <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-300">{error}</div> : null}
          {message ? <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-300">{message}</div> : null}

          {!isLoading ? (
            <form id="store-settings-form" className="space-y-5" onSubmit={saveSettings}>
              <SettingsSection title="Store identity" description="Client-facing name, copy, and contact details.">
                <div className="grid gap-4 lg:grid-cols-2">
                  <Input label="Store name" value={form.storeName} onChange={(value) => updateForm("storeName", value)} />
                  <Input label="Store tagline" value={form.storeTagline} onChange={(value) => updateForm("storeTagline", value)} />
                  <Input label="Store email" value={form.storeEmail} onChange={(value) => updateForm("storeEmail", value)} />
                  <Input label="Support email" value={form.supportEmail} onChange={(value) => updateForm("supportEmail", value)} />
                  <Input label="Store phone" value={form.storePhone} onChange={(value) => updateForm("storePhone", value)} />
                  <Input label="Store address" value={form.storeAddress} onChange={(value) => updateForm("storeAddress", value)} />
                </div>
                <Textarea label="Store description" value={form.storeDescription} onChange={(value) => updateForm("storeDescription", value)} />
              </SettingsSection>

              <SettingsSection title="Branding" description="Logo, favicon, colors, and social sharing media.">
                <div className="grid gap-4 lg:grid-cols-2">
                  <Input label="Logo URL" value={form.logo} onChange={(value) => updateForm("logo", value)} />
                  <Input label="Favicon URL" value={form.favicon} onChange={(value) => updateForm("favicon", value)} />
                  <ColorInput label="Primary color" value={form.primaryColor} onChange={(value) => updateForm("primaryColor", value)} />
                  <ColorInput label="Secondary color" value={form.secondaryColor} onChange={(value) => updateForm("secondaryColor", value)} />
                  <Input label="Open Graph image URL" value={form.ogImage} onChange={(value) => updateForm("ogImage", value)} />
                </div>
              </SettingsSection>

              <SettingsSection title="Announcement bar" description="Short promotional message shown above the storefront header.">
                <div className="grid gap-3 sm:flex sm:flex-wrap">
                  <Checkbox label="Show announcement bar" checked={form.announcementBarEnabled} onChange={(value) => updateForm("announcementBarEnabled", value)} />
                </div>
                <div className="grid gap-4 lg:grid-cols-[1fr_220px_1fr]">
                  <Input label="Announcement text" value={form.announcementText} onChange={(value) => updateForm("announcementText", value)} />
                  <Input label="Link label" value={form.announcementLinkLabel} onChange={(value) => updateForm("announcementLinkLabel", value)} />
                  <Input label="Link URL" value={form.announcementLinkUrl} onChange={(value) => updateForm("announcementLinkUrl", value)} />
                </div>
              </SettingsSection>

              <SettingsSection title="SEO" description="Default metadata for storefront pages and sharing previews.">
                <div className="grid gap-4 lg:grid-cols-2">
                  <Input label="Meta title" value={form.metaTitle} onChange={(value) => updateForm("metaTitle", value)} />
                  <Input label="Meta keywords, comma separated" value={form.metaKeywords} onChange={(value) => updateForm("metaKeywords", value)} />
                </div>
                <Textarea label="Meta description" value={form.metaDescription} onChange={(value) => updateForm("metaDescription", value)} />
              </SettingsSection>

              <SettingsSection title="Commerce" description="Currency, delivery, tax, and accepted payment methods.">
                <div className="grid gap-4 lg:grid-cols-4">
                  <Input label="Currency" value={form.currency} onChange={(value) => updateForm("currency", value.toUpperCase())} />
                  <Input label="Currency symbol" value={form.currencySymbol} onChange={(value) => updateForm("currencySymbol", value)} />
                  <Input label="Country" value={form.country} onChange={(value) => updateForm("country", value)} />
                  <Input label="Language" value={form.language} onChange={(value) => updateForm("language", value)} />
                  <Input label="Timezone" value={form.timezone} onChange={(value) => updateForm("timezone", value)} />
                  <Input label="Delivery fee" value={form.deliveryFee} onChange={(value) => updateForm("deliveryFee", value)} type="number" />
                  <Input label="Free delivery threshold" value={form.freeDeliveryThreshold} onChange={(value) => updateForm("freeDeliveryThreshold", value)} type="number" />
                  <Input label="Tax rate" value={form.taxRate} onChange={(value) => updateForm("taxRate", value)} type="number" />
                </div>
                <div className="grid gap-3 sm:flex sm:flex-wrap">
                  <Checkbox label="Cash on delivery" checked={form.cashOnDeliveryEnabled} onChange={(value) => updateForm("cashOnDeliveryEnabled", value)} />
                  <Checkbox label="Online payment" checked={form.onlinePaymentEnabled} onChange={(value) => updateForm("onlinePaymentEnabled", value)} />
                  <Checkbox label="Bank transfer" checked={form.bankTransferEnabled} onChange={(value) => updateForm("bankTransferEnabled", value)} />
                </div>
              </SettingsSection>

              <SettingsSection title="Social and policy links" description="Public links used by client storefronts and handoff pages.">
                <div className="grid gap-4 lg:grid-cols-3">
                  <Input label="Facebook" value={form.facebook} onChange={(value) => updateForm("facebook", value)} />
                  <Input label="Instagram" value={form.instagram} onChange={(value) => updateForm("instagram", value)} />
                  <Input label="Twitter" value={form.twitter} onChange={(value) => updateForm("twitter", value)} />
                  <Input label="LinkedIn" value={form.linkedin} onChange={(value) => updateForm("linkedin", value)} />
                  <Input label="YouTube" value={form.youtube} onChange={(value) => updateForm("youtube", value)} />
                  <Input label="TikTok" value={form.tiktok} onChange={(value) => updateForm("tiktok", value)} />
                  <Input label="WhatsApp" value={form.whatsapp} onChange={(value) => updateForm("whatsapp", value)} />
                  <Input label="Privacy policy URL" value={form.privacyPolicyUrl} onChange={(value) => updateForm("privacyPolicyUrl", value)} />
                  <Input label="Terms URL" value={form.termsAndConditionsUrl} onChange={(value) => updateForm("termsAndConditionsUrl", value)} />
                  <Input label="Return policy URL" value={form.returnPolicyUrl} onChange={(value) => updateForm("returnPolicyUrl", value)} />
                </div>
              </SettingsSection>

              <SettingsSection title="Operations" description="Store availability, maintenance copy, and footer text.">
                <div className="grid gap-3 sm:flex sm:flex-wrap">
                  <Checkbox label="Store active" checked={form.isStoreActive} onChange={(value) => updateForm("isStoreActive", value)} />
                  <Checkbox label="Maintenance mode" checked={form.maintenanceMode} onChange={(value) => updateForm("maintenanceMode", value)} />
                </div>
                <Textarea label="Maintenance message" value={form.maintenanceMessage} onChange={(value) => updateForm("maintenanceMessage", value)} />
                <Input label="Copyright text" value={form.copyrightText} onChange={(value) => updateForm("copyrightText", value)} />
              </SettingsSection>

              <section className="flex flex-col gap-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="font-admin-heading text-xl font-semibold text-white">Save settings</h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    {formatUpdatedAt(settings?.updatedAt)}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={isResetting}
                    onClick={resetSettings}
                    className="h-11 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 text-sm font-semibold text-red-300 hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isResetting ? "Resetting..." : "Reset defaults"}
                  </button>
                  <button type="submit" disabled={isSaving || !isDirty} className="h-11 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">
                    {isSaving ? "Saving..." : "Save settings"}
                  </button>
                </div>
              </section>
            </form>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-3 truncate text-2xl font-semibold text-white">{value}</p>
    </article>
  );
}

function SettingsSection({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
      <div className="border-b border-zinc-800 pb-4">
        <h2 className="font-admin-heading text-xl font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-400">{description}</p>
      </div>
      {children}
    </section>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
      />
    </label>
  );
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <div className="flex h-11 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 focus-within:border-emerald-500">
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-12 border-0 bg-transparent p-1" />
        <input value={value} onChange={(event) => onChange(event.target.value)} className="min-w-0 flex-1 border-0 bg-zinc-900 px-3 text-sm text-white outline-none" />
      </div>
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
      />
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex h-11 items-center gap-3 rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300">
      <span className={`h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={`block h-5 w-5 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
      </span>
      {label}
    </label>
  );
}
