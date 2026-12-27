"use client";

import { brandPalette, isHexColor, isTooLightForButtons, readTrackingId, whatsappLink, type TrackingIds } from "@shoppilot/shared";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { PhotosField } from "../components/PhotosField";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import type { SettingsResponse, StoreSettings } from "./types";
import { ask } from "../components/AskWindow";
import { storefrontUrl } from "../lib/storefront";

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
  primaryColor: "#111827",
  secondaryColor: "#f59e0b",
  metaTitle: "",
  metaDescription: "",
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
  cashOnDeliveryEnabled: true,
  bankTransferEnabled: false,
  bankTransferDetails: "",
  maintenanceMode: false,
  maintenanceMessage: "",
  isStoreActive: true,
  guestCheckoutEnabled: true,
  returnDays: "0",
  metaPixelId: "",
  tiktokPixelId: "",
  googleAnalyticsId: "",
  askBeforeTracking: false,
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

const toNumber = (value: string, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback;
};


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
  primaryColor: settings?.primaryColor ?? "#111827",
  secondaryColor: settings?.secondaryColor ?? "#f59e0b",
  metaTitle: settings?.metaTitle ?? "",
  metaDescription: settings?.metaDescription ?? "",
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
  cashOnDeliveryEnabled: settings?.cashOnDeliveryEnabled ?? true,
  bankTransferEnabled: settings?.bankTransferEnabled ?? false,
  bankTransferDetails: settings?.bankTransferDetails ?? "",
  maintenanceMode: settings?.maintenanceMode ?? false,
  maintenanceMessage: settings?.maintenanceMessage ?? "",
  isStoreActive: settings?.isStoreActive ?? true,
  guestCheckoutEnabled: settings?.guestCheckoutEnabled ?? true,
  returnDays: String(settings?.returnDays ?? 0),
  metaPixelId: settings?.metaPixelId ?? "",
  tiktokPixelId: settings?.tiktokPixelId ?? "",
  googleAnalyticsId: settings?.googleAnalyticsId ?? "",
  askBeforeTracking: settings?.askBeforeTracking ?? false,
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
  primaryColor: form.primaryColor,
  secondaryColor: form.secondaryColor,
  metaTitle: form.metaTitle.trim(),
  metaDescription: form.metaDescription.trim(),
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
  cashOnDeliveryEnabled: form.cashOnDeliveryEnabled,
  bankTransferEnabled: form.bankTransferEnabled,
  bankTransferDetails: form.bankTransferDetails.trim(),
  maintenanceMode: form.maintenanceMode,
  maintenanceMessage: form.maintenanceMessage.trim(),
  isStoreActive: form.isStoreActive,
  guestCheckoutEnabled: form.guestCheckoutEnabled,
  returnDays: toNumber(form.returnDays),
  metaPixelId: form.metaPixelId.trim(),
  tiktokPixelId: form.tiktokPixelId.trim(),
  googleAnalyticsId: form.googleAnalyticsId.trim(),
  askBeforeTracking: form.askBeforeTracking,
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

  // The setup list links to a section, which only exists once the settings have loaded.
  useEffect(() => {
    if (!isLoading && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [isLoading]);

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
      setError(getApiErrorMessage(saveError, "Unable to update store settings"));
    } finally {
      setIsSaving(false);
    }
  };

  const resetSettings = async () => {
    if (!(await ask({ title: "Reset all settings?", text: "Your store name, contact details, delivery fees, payment ways and colours go back to how a new store starts. You cannot undo this. Products and orders stay.", yes: "Reset all", danger: true }))) return;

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
              <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Store settings</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">The name, contact details, colours and prices for delivery of your store.</p>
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
            <SummaryCard label="Status" value={form.maintenanceMode ? "Website closed" : form.isStoreActive ? "Open" : "Orders paused"} />
          </section>

          {isLoading ? <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm text-zinc-500 shadow-xl">Loading settings...</div> : null}
          {error ? <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-300">{error}</div> : null}
          {message ? <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-300">{message}</div> : null}

          {!isLoading ? (
            <form id="store-settings-form" className="space-y-5" onSubmit={saveSettings}>
              <SettingsSection id="identity" title="Store identity" description="Client-facing name, copy, and contact details.">
                <div className="grid gap-4 lg:grid-cols-2">
                  <Input label="Store name" value={form.storeName} onChange={(value) => updateForm("storeName", value)} />
                  <Input label="Store tagline" value={form.storeTagline} onChange={(value) => updateForm("storeTagline", value)} />
                  <Input label="Store email" hint="New order alerts are sent here, once email sending is set up. Customers see it only when Support email is empty." value={form.storeEmail} onChange={(value) => updateForm("storeEmail", value)} />
                  <Input label="Support email" value={form.supportEmail} onChange={(value) => updateForm("supportEmail", value)} />
                  <Input label="Store phone" value={form.storePhone} onChange={(value) => updateForm("storePhone", value)} />
                  <Input label="Store address" value={form.storeAddress} onChange={(value) => updateForm("storeAddress", value)} />
                </div>
                <Textarea label="Store description" value={form.storeDescription} onChange={(value) => updateForm("storeDescription", value)} />
              </SettingsSection>

              <SettingsSection id="branding" title="Branding" description="Logo, favicon, colors, and social sharing media.">
                <div className="grid gap-4 lg:grid-cols-2">
                  <PhotosField single look="logo" label="Logo" hint="A PNG with a see-through background looks best." value={form.logo ? [form.logo] : []} onChange={([url = ""]) => updateForm("logo", url)} />
                  <PhotosField single look="logo" label="Browser tab icon" hint="A small square picture. When this is empty, your logo is used." value={form.favicon ? [form.favicon] : []} onChange={([url = ""]) => updateForm("favicon", url)} />
                  <ColorInput label="Button color" value={form.primaryColor} onChange={(value) => updateForm("primaryColor", value)} />
                  <ColorInput label="Highlight color" value={form.secondaryColor} onChange={(value) => updateForm("secondaryColor", value)} />
                  <PhotosField single label="Photo for shared links" hint="Shown when somebody shares a link to your store on WhatsApp or Facebook. A wide photo works best." value={form.ogImage ? [form.ogImage] : []} onChange={([url = ""]) => updateForm("ogImage", url)} />
                </div>
                <BrandPreview primaryColor={form.primaryColor} secondaryColor={form.secondaryColor} />
              </SettingsSection>

              <SettingsSection title="Announcement bar" description="The messages at the very top of your store have their own page.">
                <Link href="/announcement-bar" className="inline-flex min-h-11 items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-zinc-500 hover:bg-zinc-800">Edit announcement messages</Link>
              </SettingsSection>

              <SettingsSection title="Google and shared links" description="What people read when they find your home page on Google, or when somebody sends them a link.">
                <Input label="Title" hint="Best left empty: then it is your store&apos;s name." value={form.metaTitle} onChange={(value) => updateForm("metaTitle", value)} />
                <Textarea label="Short text under the title" value={form.metaDescription} onChange={(value) => updateForm("metaDescription", value)} />
              </SettingsSection>

              <SettingsSection id="commerce" title="Commerce" description="Currency, delivery and the ways customers can pay.">
                <div className="grid gap-4 lg:grid-cols-4">
                  <Input label="Currency" value={form.currency} onChange={(value) => updateForm("currency", value.toUpperCase())} />
                  <Input label="Currency symbol" value={form.currencySymbol} onChange={(value) => updateForm("currencySymbol", value)} />
                  <Input label="Country" value={form.country} onChange={(value) => updateForm("country", value)} />
                  <Input label="Language code" hint="Such as en or ur." value={form.language} onChange={(value) => updateForm("language", value)} />
                  <Input label="Timezone" value={form.timezone} onChange={(value) => updateForm("timezone", value)} />
                  <Input label="Delivery fee" value={form.deliveryFee} onChange={(value) => updateForm("deliveryFee", value)} type="number" />
                  <Input label="Free delivery from" hint="Order amount, used by checkout and your store. 0 switches free delivery off." value={form.freeDeliveryThreshold} onChange={(value) => updateForm("freeDeliveryThreshold", value)} type="number" />
                  <Input label="Days to return an item" hint="Counted from delivery. Customers ask on the Track your order page, and you decide. 0 switches this off." value={form.returnDays} onChange={(value) => updateForm("returnDays", value)} type="number" />
                </div>
                <div className="grid gap-3 sm:flex sm:flex-wrap">
                  <Checkbox label="Cash on delivery" checked={form.cashOnDeliveryEnabled} onChange={(value) => updateForm("cashOnDeliveryEnabled", value)} />
                  <Checkbox label="Bank transfer" checked={form.bankTransferEnabled} onChange={(value) => updateForm("bankTransferEnabled", value)} />
                  <Checkbox label="Order without an account" checked={form.guestCheckoutEnabled} onChange={(value) => updateForm("guestCheckoutEnabled", value)} />
                </div>
                {!form.guestCheckoutEnabled ? <p className="text-sm leading-6 text-zinc-400">Customers must sign in before they can order. Some will leave instead.</p> : null}
                {form.bankTransferEnabled ? (
                  <>
                    <Textarea label="Where customers send the money" value={form.bankTransferDetails} onChange={(value) => updateForm("bankTransferDetails", value)} />
                    {form.bankTransferDetails.trim() ? (
                      <p className="text-sm leading-6 text-zinc-400">Customers see this after they order by bank transfer, with their order number and the amount. Check every number carefully.</p>
                    ) : (
                      <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">Write your bank name, account title and account number or IBAN. Easypaisa and JazzCash work too. Until then, customers cannot choose bank transfer.</p>
                    )}
                  </>
                ) : null}
                {!form.cashOnDeliveryEnabled && !(form.bankTransferEnabled && form.bankTransferDetails.trim()) ? (
                  <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">Customers have no way to pay, so nobody can order.</p>
                ) : null}
                <p className="text-sm leading-6 text-zinc-400">Card payments are not available yet. They need an account with a payment company, connected by a developer.</p>
              </SettingsSection>

              <SettingsSection title="Social and policy links" description="Public links used by client storefronts and handoff pages.">
                <div className="grid gap-4 lg:grid-cols-3">
                  <Input label="Facebook" value={form.facebook} onChange={(value) => updateForm("facebook", value)} />
                  <Input label="Instagram" value={form.instagram} onChange={(value) => updateForm("instagram", value)} />
                  <Input label="Twitter" value={form.twitter} onChange={(value) => updateForm("twitter", value)} />
                  <Input label="LinkedIn" value={form.linkedin} onChange={(value) => updateForm("linkedin", value)} />
                  <Input label="YouTube" value={form.youtube} onChange={(value) => updateForm("youtube", value)} />
                  <Input label="TikTok" value={form.tiktok} onChange={(value) => updateForm("tiktok", value)} />
                  <Input label="WhatsApp number" value={form.whatsapp} onChange={(value) => updateForm("whatsapp", value)} hint={form.whatsapp.trim() && !whatsappLink(form.whatsapp, { currency: form.currency }) ? "This number does not work with WhatsApp. Write it like +92 300 1234567." : "Shoppers can ask about a product with one tap. Example: 0300 1234567"} />
                  <Input label="Privacy policy URL" value={form.privacyPolicyUrl} onChange={(value) => updateForm("privacyPolicyUrl", value)} />
                  <Input label="Terms URL" value={form.termsAndConditionsUrl} onChange={(value) => updateForm("termsAndConditionsUrl", value)} />
                  <Input label="Return policy URL" value={form.returnPolicyUrl} onChange={(value) => updateForm("returnPolicyUrl", value)} />
                </div>
              </SettingsSection>

              <SettingsSection id="ads" title="Ads and visitor numbers" description="Only if you advertise. Each company then learns which products people look at, put in the bag and buy, so your ads reach people who shop.">
                <div className="grid gap-4 lg:grid-cols-3">
                  <TrackingInput kind="metaPixelId" label="Facebook and Instagram" where="Meta Events Manager, in Data sources. It is a long number." value={form.metaPixelId} onChange={(value) => updateForm("metaPixelId", value)} />
                  <TrackingInput kind="tiktokPixelId" label="TikTok" where="TikTok Ads Manager, in Events. It has about 20 letters and digits." value={form.tiktokPixelId} onChange={(value) => updateForm("tiktokPixelId", value)} />
                  <TrackingInput kind="googleAnalyticsId" label="Google Analytics" where="Google Analytics, in Admin, Data streams. It starts with G-." value={form.googleAnalyticsId} onChange={(value) => updateForm("googleAnalyticsId", value)} />
                </div>
                <div className="grid gap-3 sm:flex sm:flex-wrap">
                  <Checkbox label="Ask visitors first" checked={form.askBeforeTracking} onChange={(value) => updateForm("askBeforeTracking", value)} />
                </div>
                <p className="text-sm leading-6 text-zinc-400">
                  {form.askBeforeTracking
                    ? "Visitors see a small question first. Nothing is sent before they say yes."
                    : "Turn this on when you sell to people in Europe or the UK. The law there asks for it."}{" "}
                  Names, emails, phone numbers and addresses are never sent. Mention these companies in your privacy policy.
                </p>
                <ProductLists />
              </SettingsSection>

              <SettingsSection id="operations" title="Open or closed" description="Pause orders or close the website, for example during holidays.">
                <div className="grid gap-3 sm:flex sm:flex-wrap">
                  <Checkbox label="Take orders" checked={form.isStoreActive} onChange={(value) => updateForm("isStoreActive", value)} />
                  <Checkbox label="Close the whole website" checked={form.maintenanceMode} onChange={(value) => updateForm("maintenanceMode", value)} />
                </div>
                <p className="text-sm leading-6 text-zinc-400">
                  {form.maintenanceMode
                    ? "After you save, customers see only your message below. They cannot look at products or order."
                    : form.isStoreActive
                      ? "Your store is open and takes orders."
                      : "After you save, customers can look around but cannot order. Your message below shows at the top of every page."}
                </p>
                <Textarea label="Message for customers while closed" value={form.maintenanceMessage} onChange={(value) => updateForm("maintenanceMessage", value)} />
                <Input label="Last line of your store" hint="Best left empty: then it shows this year and your store&apos;s name by itself." value={form.copyrightText} onChange={(value) => updateForm("copyrightText", value)} />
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

function SettingsSection({ id, title, description, children }: { id?: string; title: string; description: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
      <div className="border-b border-zinc-800 pb-4">
        <h2 className="font-admin-heading text-xl font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-400">{description}</p>
      </div>
      {children}
    </section>
  );
}

function Input({ label, value, onChange, type = "text", hint }: { label: string; value: string; onChange: (value: string) => void; type?: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
      />
      {hint ? <span className="mt-2 block text-sm leading-6 text-zinc-400">{hint}</span> : null}
    </label>
  );
}

function TrackingInput({ kind, label, where, value, onChange }: { kind: keyof TrackingIds; label: string; where: string; value: string; onChange: (value: string) => void }) {
  const isWrong = value.trim() !== "" && !readTrackingId(kind, value);
  // Owners often copy the whole piece of code. The id is taken out of it.
  return <Input label={label} value={value} onChange={(typed) => onChange(readTrackingId(kind, typed) || typed)} hint={isWrong ? `This does not look like the right id. Find it in ${where}` : `Find it in ${where} You can also paste the whole code.`} />;
}

/** The addresses only work on the store's own web server, so the owner gets a hint while it is not online yet. */
function ProductLists() {
  const [copied, setCopied] = useState("");
  const lists = [
    { name: "Facebook and Instagram", address: storefrontUrl("/products-meta.xml"), where: "Meta Commerce Manager: Catalog, Data sources, Data feed." },
    { name: "Google", address: storefrontUrl("/products-google.xml"), where: "Google Merchant Center: Products, Add products from a file." }
  ];
  const isLocal = /^https?:\/\/([^/]*\.)?(localhost|127\.0\.0\.1)(:|\/|$)/.test(lists[0]!.address);
  const copy = (address: string) => {
    void navigator.clipboard.writeText(address).then(() => setCopied(address), () => setCopied(""));
  };

  return (
    <div className="space-y-4 border-t border-zinc-800 pt-5">
      <div>
        <h3 className="text-base font-semibold text-white">Your product list</h3>
        <p className="mt-1 text-sm leading-6 text-zinc-400">Give these companies the address once. They read it again by themselves, always with your prices, sales and stock of that moment. Hidden products and products without a photo are left out.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {lists.map(({ name, address, where }) => (
          <div key={name}>
            <label className="mb-2 block text-sm font-semibold text-zinc-300" htmlFor={address}>{name}</label>
            <div className="flex gap-2">
              <input id={address} readOnly value={address} onFocus={(event) => event.target.select()} className="h-11 min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-zinc-300 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15" />
              <button type="button" onClick={() => copy(address)} aria-label={`Copy the address for ${name}`} className="h-11 shrink-0 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 hover:bg-zinc-900">
                {copied === address ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="mt-2 text-sm leading-6 text-zinc-400">{where}</p>
          </div>
        ))}
      </div>
      <p role="status" className="sr-only">{copied ? "The address is copied." : ""}</p>
      {isLocal ? <p className="text-sm leading-6 text-amber-200">Your store is only on this computer now. The addresses work when it is online.</p> : null}
    </div>
  );
}

function BrandPreview({ primaryColor, secondaryColor }: { primaryColor: string; secondaryColor: string }) {
  const palette = brandPalette(primaryColor, secondaryColor);
  const warning = !isHexColor(primaryColor) || !isHexColor(secondaryColor)
    ? "Write colors like #0f766e, or click the color box to choose one."
    : isTooLightForButtons(primaryColor)
      ? "This button color is too light to see on a white page, so your store uses black buttons instead."
      : "";

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-zinc-300">Preview</p>
      <div className="flex flex-wrap items-center gap-4 rounded-2xl p-5" style={{ backgroundColor: "#ffffff" }}>
        <span className="inline-flex min-h-12 items-center rounded-full px-7 text-sm font-bold" style={{ backgroundColor: palette.brand, color: palette.onBrand }}>Add to bag</span>
        <span className="inline-flex min-h-12 items-center rounded-full border px-7 text-sm font-bold" style={{ borderColor: palette.brandInk, color: palette.brandInk }}>View bag</span>
        <span className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider" style={{ backgroundColor: palette.accent, color: palette.onAccent }}>Sale</span>
      </div>
      <p className="mt-2 text-sm leading-6 text-zinc-400">Text on buttons and labels turns white or dark by itself, so it stays readable. Hero and announcement colors are set on their own pages.</p>
      {warning ? <p className="mt-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">{warning}</p> : null}
    </div>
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
