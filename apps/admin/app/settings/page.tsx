"use client";

import { countries, readLanguage, readTrackingId, shopLanguages, storeType, storeTypes, whatsappLink, type TrackingIds, say, priceText, habitsOf } from "@shoppilot/shared";
import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { FormPage, FormSection, MoreSettings, SaveBar } from "../components/formParts";
import { ListState } from "../components/listParts";
import { PhotosField } from "../components/PhotosField";
import { Area, Input, RowButton, Select, Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { refreshData, useData } from "../lib/useData";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import type { PageListResponse } from "../pages/types";
import { PayToFields } from "./PayToFields";
import { ProductLists } from "./ProductLists";
import { changesIn, findProblem, formFromSettings, type SettingsForm } from "./settingsData";
import type { SettingsResponse, StoreSettings } from "./types";

/** The parts of this page. Other pages link to them by these names. */
const parts = [["identity", "Your shop"], ["contact", "Contact"], ["branding", "Logo"], ["commerce", "Paying"], ["delivery", "Delivery"], ["gifts", "Gifts"], ["place", "Country"], ["languages", "Languages"], ["operations", "Open or closed"], ["policies", "Rules"], ["ads", "Google and ads"]] as const;

const languageOptions = Object.entries(shopLanguages).map(([code, { name, inEnglish }]): [string, string] => [code, name === inEnglish ? name : `${inEnglish} (${name})`]);
const textLink = "font-semibold text-emerald-400 underline-offset-4 hover:underline";

export default function SettingsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Settings />
      </AdminLayout>
    </AuthGuard>
  );
}

function Settings() {
  const { data, error, mutate } = useData<SettingsResponse>("/api/settings");
  // Read once: what somebody types here must not go away when the settings are read again.
  const [start, setStart] = useState<{ settings: StoreSettings; round: number } | null>(null);
  if (data && !start) setStart({ settings: data.settings, round: 0 });

  return (
    <FormPage title="Store settings" text="Your name, how people reach you, how they pay, and when you are open.">
      <ListState error={error} problem="Your settings could not load. Please try again." onRetry={() => void mutate()} isLoading={!start} isEmpty={false} empty={null}>
        {start ? <SettingsParts key={start.round} settings={start.settings} onReset={(settings) => setStart({ settings, round: start.round + 1 })} /> : null}
      </ListState>
    </FormPage>
  );
}

function SettingsParts({ settings, onReset }: { settings: StoreSettings; onReset: (settings: StoreSettings) => void }) {
  const toast = useAdminToast();
  const [saved, setSaved] = useState(settings);
  const [form, setForm] = useState<SettingsForm>(() => formFromSettings(settings));
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const isDirty = Object.keys(changesIn(form, saved)).length > 0;
  useLeaveWarning(isDirty);

  // Other pages link to one part of this one, which only exists now.
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  const change = (patch: Partial<SettingsForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setError("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = findProblem(form, saved);
    if (problem) {
      setError(problem.message);
      document.getElementById(problem.part)?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (!isDirty) return toast.success("Everything is saved.");
    setIsBusy(true);
    try {
      const { data } = await apiFetch<SettingsResponse>("/api/settings", { method: "PATCH", body: JSON.stringify(changesIn(form, saved)) });
      if (data) {
        setSaved(data.settings);
        setForm(formFromSettings(data.settings));
      }
      void refreshData("/api/settings");
      toast.success("Saved.");
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  const reset = async () => {
    if (!(await ask({ title: "Reset all settings?", text: say("Your store name, contact details, delivery fees, payment ways, look and colours go back to how a new store starts. You cannot undo this. Products and orders stay."), yes: "Reset all", danger: true }))) return;
    setIsBusy(true);
    try {
      const { data } = await apiFetch<SettingsResponse>("/api/settings/reset", { method: "POST" });
      void refreshData("/api/settings");
      toast.success("Your settings are like those of a new store.");
      if (data) onReset(data.settings);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The settings could not be reset. Please try again."));
      setIsBusy(false);
    }
  };

  const symbol = form.currencySymbol.trim();
  const local = habitsOf(form.country);
  const canPayByBank = form.bankTransferEnabled && Boolean(form.payTo.length || form.payNote.trim());

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-5">
      <nav aria-label="On this page" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {parts.map(([id, name]) => <a key={id} href={`#${id}`} className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-zinc-800 px-4 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400">{name}</a>)}
      </nav>

      <Part id="identity">
        <FormSection title="Your shop">
          <Input label="Name" value={form.storeName} onChange={(storeName) => change({ storeName })} />
          <Select label="What do you sell?" hint={`${storeType(form.storeType).examples}. Your product pages ask the right questions for it. You can change this at any time, and nothing you wrote is lost.`} value={form.storeType} onChange={(type) => change({ storeType: type })} options={storeTypes.map(({ id }): [string, string] => [id, storeType(id).name])} />
          <Input label="A few words about it (optional)" hint="They stand below your name at the end of every page." placeholder="Clothes that you keep" value={form.storeTagline} onChange={(storeTagline) => change({ storeTagline })} />
          <Area label="Two or three sentences (optional)" hint="Shoppers read them on your contact page and at the end of every page." value={form.storeDescription} onChange={(storeDescription) => change({ storeDescription })} />
        </FormSection>
      </Part>

      <Part id="contact">
        <FormSection title="How people reach you" text="Shoppers see these on your contact page and at the end of every page.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Phone" value={form.storePhone} onChange={(storePhone) => change({ storePhone })} />
            <Input label="WhatsApp" hint="Shoppers can ask about a product with one tap." placeholder={local.phone} problem={form.whatsapp.trim() && !whatsappLink(form.whatsapp, { currency: form.currency }) ? "This number does not work with WhatsApp. Write it with a + and the code of your country in front." : undefined} value={form.whatsapp} onChange={(whatsapp) => change({ whatsapp })} />
            <Input type="email" label="Email for shoppers" value={form.supportEmail} onChange={(supportEmail) => change({ supportEmail })} />
            <Input type="email" label="Email for new orders" hint={form.supportEmail.trim() ? "Only for you: we write here when an order comes in." : "We write here when an order comes in. Shoppers see it too, while the other one is empty."} value={form.storeEmail} onChange={(storeEmail) => change({ storeEmail })} />
          </div>
          <Input label="Address" value={form.storeAddress} onChange={(storeAddress) => change({ storeAddress })} />
          {local.taxNumber || form.taxNumber ? <Input label={`${local.taxNumber || "Tax number"} (optional)`} hint="It stands on your invoices. Leave it empty if you have none." value={form.taxNumber} onChange={(taxNumber) => change({ taxNumber: taxNumber.slice(0, 40) })} /> : null}
          <div className="grid gap-5 sm:grid-cols-2">
            {([["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["twitter", "X"], ["linkedin", "LinkedIn"]] as const).map(([name, label]) => <Input key={name} label={`${label} (optional)`} placeholder="https://" value={form[name]} onChange={(value) => change({ [name]: value })} />)}
          </div>
        </FormSection>
      </Part>

      <Part id="branding">
        <FormSection title="Logo and pictures">
          <PhotosField single look="logo" label="Logo" hint="A PNG with a see-through background looks best." value={form.logo ? [form.logo] : []} onChange={([logo = ""]) => change({ logo })} />
          <PhotosField single look="logo" label="Picture in the browser tab" hint="Small and square. Without one, your logo is used." value={form.favicon ? [form.favicon] : []} onChange={([favicon = ""]) => change({ favicon })} />
          <PhotosField single look="wide" label="Photo for shared links" hint="People see it when somebody sends them your store on WhatsApp or Facebook. A wide photo works best." value={form.ogImage ? [form.ogImage] : []} onChange={([ogImage = ""]) => change({ ogImage })} />
          <p className="text-sm leading-6 text-zinc-400">{say("Colours and letters are under")} <Link href="/website-builder/look" className={textLink}>{say("Look and colours")}</Link>.</p>
        </FormSection>
      </Part>

      <Part id="commerce">
        <FormSection title="How people pay">
          <Toggle label="Cash on delivery" checked={form.cashOnDeliveryEnabled} onChange={(cashOnDeliveryEnabled) => change({ cashOnDeliveryEnabled })} />
          <Toggle label={local.wallets.includes("PayPal") ? `Bank transfer, ${local.wallets[0]} or something like it` : local.wallets.length ? "Bank transfer or mobile wallet" : "Bank transfer"} checked={form.bankTransferEnabled} onChange={(bankTransferEnabled) => change({ bankTransferEnabled })} />
          {form.bankTransferEnabled ? <PayToFields country={form.country} accounts={form.payTo} note={form.payNote} onChange={change} /> : null}
          {form.bankTransferEnabled && !canPayByBank ? <Note>Add at least one account. Until then, nobody can pay this way.</Note> : null}
          {!form.cashOnDeliveryEnabled && !canPayByBank ? <Note>Shoppers have no way to pay now, so nobody can order.</Note> : null}
          <p className="text-sm leading-6 text-zinc-400">Paying by card is not there yet. It needs an account with a payment company, connected by a developer.</p>
          <Toggle label="People can order without an account" checked={form.guestCheckoutEnabled} onChange={(guestCheckoutEnabled) => change({ guestCheckoutEnabled })} />
          {form.guestCheckoutEnabled ? null : <Note>Everybody must sign in first now. Some will leave instead.</Note>}
        </FormSection>
      </Part>

      <Part id="delivery">
        <FormSection title="Delivery and returns">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input numeric label={`Delivery costs (${symbol})`} hint="0 means delivery is free." value={form.deliveryFee} onChange={(deliveryFee) => change({ deliveryFee })} />
            <Input numeric label={`Free delivery from (${symbol})`} hint="The amount of an order. 0 switches it off." value={form.freeDeliveryThreshold} onChange={(freeDeliveryThreshold) => change({ freeDeliveryThreshold })} />
          </div>
          <p className="text-sm leading-6 text-zinc-400">Other prices for other cities? Set them under <Link href="/shipping" className={textLink}>Delivery</Link>.</p>
          <Input numeric label="Days to send something back" hint="Counted from the day it arrives. People ask on the page “Track your order”, and you decide. 0 switches it off." value={form.returnDays} onChange={(returnDays) => change({ returnDays })} />
        </FormSection>
      </Part>

      <Part id="gifts">
        <FormSection title="Gifts">
          <Toggle label="Shoppers can send an order as a gift" checked={form.giftsEnabled} onChange={(giftsEnabled) => change({ giftsEnabled })} />
          {form.giftsEnabled ? (
            <>
              <p className="text-sm leading-6 text-zinc-400">{say("At the checkout they write the words for a card. You see them on the order and on the packing slip, where you can cut the card out. We tell shoppers that no prices are in the parcel, so please leave the invoice out.")}</p>
              <Toggle label="We can wrap it" checked={form.giftWrapEnabled} onChange={(giftWrapEnabled) => change({ giftWrapEnabled })} />
              {form.giftWrapEnabled ? (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input numeric label={`Wrapping costs (${symbol})`} hint="0 means it is free." value={form.giftWrapPrice} onChange={(giftWrapPrice) => change({ giftWrapPrice })} />
                  <Input label="What does it look like? (optional)" placeholder="A white box with a ribbon" value={form.giftWrapText} onChange={(giftWrapText) => change({ giftWrapText: giftWrapText.slice(0, 160) })} />
                </div>
              ) : null}
            </>
          ) : (
            <p className="text-sm leading-6 text-zinc-400">{say("Good for jewellery, perfume and everything people give away. They can write a card, and choose wrapping if you offer it.")}</p>
          )}
        </FormSection>
      </Part>

      <Part id="place">
        <FormSection title="Your country">
          <Select
            label="Where is your shop?"
            hint="This also sets your money and your clock. Prices you already wrote keep their numbers."
            value={countries.some(({ name }) => name === form.country) ? form.country : ""}
            onChange={(name) => {
              const country = countries.find((each) => each.name === name);
              if (country) change({ country: country.name, currency: country.currency, currencySymbol: country.symbol, timezone: country.timezone });
            }}
            options={[["", form.country ? `${form.country} (your own words)` : "Another country"], ...countries.map(({ name }): [string, string] => [name, name])]}
          />
          <p className="text-sm leading-6 text-zinc-400">Prices look like this: <strong className="font-semibold text-strong">{priceText(symbol, 1500)}</strong></p>
        </FormSection>
      </Part>
      <MoreSettings title="Another country or currency" hint="Only if yours is not in the list">
        <Input label="Country" value={form.country} onChange={(country) => change({ country })} />
        <Input label="Currency" hint="Its three letters, such as USD." value={form.currency} onChange={(currency) => change({ currency: currency.toUpperCase() })} />
        <Input label="Sign in front of prices" value={form.currencySymbol} onChange={(currencySymbol) => change({ currencySymbol })} />
        <Input label="Time zone" hint={`Such as ${countries.find(({ name }) => name === form.country)?.timezone ?? "Europe/London"}. Sales begin and end by this clock.`} value={form.timezone} onChange={(timezone) => change({ timezone })} />
      </MoreSettings>

      <Part id="languages">
        <FormSection title="Languages of your store" text="The buttons, the checkout, the emails and the ready WhatsApp messages are there in each of these.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              label="Your first language"
              hint="The one you write your products in."
              value={readLanguage(form.language) ?? form.language}
              onChange={(language) => change({ language, ...(readLanguage(form.secondLanguage) === language ? { secondLanguage: "" } : {}) })}
              options={[...(readLanguage(form.language) ? [] : [[form.language, form.language || "Please choose"] as [string, string]]), ...languageOptions]}
            />
            <Select label="A second language" hint="Shoppers change it at the top of your store." value={form.secondLanguage} onChange={(secondLanguage) => change({ secondLanguage })} options={[["", "No second language"], ...languageOptions.filter(([code]) => code !== readLanguage(form.language))]} />
          </div>
          {saved.secondLanguage ? <p className="text-sm leading-6 text-zinc-400">Your own words, such as names and descriptions: <Link href="/translations" className={textLink}>write them in your second language</Link>.</p> : null}
        </FormSection>
      </Part>

      <Part id="operations">
        <FormSection title="Open or closed" text="For holidays, or when you need a break.">
          <Toggle label="Take orders" checked={form.isStoreActive} onChange={(isStoreActive) => change({ isStoreActive })} />
          <Toggle label="Close the whole website" checked={form.maintenanceMode} onChange={(maintenanceMode) => change({ maintenanceMode })} />
          <p className={`text-sm leading-6 ${form.maintenanceMode || !form.isStoreActive ? "text-amber-300" : "text-zinc-400"}`}>
            {form.maintenanceMode ? "After you save, people see only your message below. They cannot look at products or order." : form.isStoreActive ? "Your store is open and takes orders." : "After you save, people can look around but cannot order. Your message stands at the top of every page."}
          </p>
          {form.maintenanceMode || !form.isStoreActive || form.maintenanceMessage ? <Area label="Your message while you are closed" placeholder="We are back on Monday." value={form.maintenanceMessage} onChange={(maintenanceMessage) => change({ maintenanceMessage })} /> : null}
        </FormSection>
      </Part>

      <Part id="policies">
        <FormSection title="Your rules" text="Shoppers find these at the end of every page and at the checkout.">
          <PolicyChoice label="Returns" value={form.returnPolicyUrl} onChange={(returnPolicyUrl) => change({ returnPolicyUrl })} />
          <PolicyChoice label="Privacy" value={form.privacyPolicyUrl} onChange={(privacyPolicyUrl) => change({ privacyPolicyUrl })} />
          <PolicyChoice label="Terms and conditions" value={form.termsAndConditionsUrl} onChange={(termsAndConditionsUrl) => change({ termsAndConditionsUrl })} />
          <p className="text-sm leading-6 text-zinc-400">You write these pages under <Link href="/pages" className={textLink}>About, policies and more</Link>. The first words are already there.</p>
        </FormSection>
      </Part>

      <Part id="ads">
        <FormSection title="Google" text="What people read when they find your home page on Google, or when somebody sends them a link.">
          <Input label="Title" hint="Best left empty: then it is the name of your shop." value={form.metaTitle} onChange={(metaTitle) => change({ metaTitle })} />
          <Area label="The words below it" value={form.metaDescription} onChange={(metaDescription) => change({ metaDescription })} />
        </FormSection>
      </Part>

      <FormSection title="Ads and visitor numbers" text="Only if you advertise. Each company then learns which products people look at, put in the bag and buy, so your ads reach people who shop.">
        <TrackingInput kind="metaPixelId" label="Facebook and Instagram" where="Meta Events Manager, in Data sources. It is a long number." value={form.metaPixelId} onChange={(metaPixelId) => change({ metaPixelId })} />
        <TrackingInput kind="tiktokPixelId" label="TikTok" where="TikTok Ads Manager, in Events. It has about 20 letters and digits." value={form.tiktokPixelId} onChange={(tiktokPixelId) => change({ tiktokPixelId })} />
        <TrackingInput kind="googleAnalyticsId" label="Google Analytics" where="Google Analytics, in Admin, Data streams. It starts with G-." value={form.googleAnalyticsId} onChange={(googleAnalyticsId) => change({ googleAnalyticsId })} />
        <Toggle label="Ask visitors first" checked={form.askBeforeTracking} onChange={(askBeforeTracking) => change({ askBeforeTracking })} />
        <p className="text-sm leading-6 text-zinc-400">{form.askBeforeTracking ? "Visitors see a small question first. Nothing is sent before they say yes." : "Turn this on when you sell to people in Europe or the UK. The law there asks for it."} Names, emails, phone numbers and addresses are never sent. Mention these companies on your privacy page.</p>
        <ProductLists />
      </FormSection>

      <MoreSettings>
        <Input label="Last line of your store" hint="Best left empty: then it shows this year and your name by itself." value={form.copyrightText} onChange={(copyrightText) => change({ copyrightText })} />
        <div className="md:col-span-2"><RowButton danger disabled={isBusy} onClick={() => void reset()}>Reset all settings</RowButton></div>
      </MoreSettings>

      <SaveBar label="Save" isSaving={isBusy} error={error} isDirty={isDirty} />
    </form>
  );
}

const Part = ({ id, children }: { id: string; children: ReactNode }) => <div id={id} className="scroll-mt-24">{children}</div>;
const Note = ({ children }: { children: ReactNode }) => <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-200">{children}</p>;

/** One of the owner's own pages, so nobody has to copy a web address. */
function PolicyChoice({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const pages = (useData<PageListResponse>("/api/pages?page=1&limit=100&status=published&sortBy=title&sortOrder=asc").data?.pages ?? []).map(({ slug, title }): [string, string] => [`/pages/${slug}`, title]);
  const isOther = value.trim() !== "" && !pages.some(([address]) => address === value.trim());
  return <Select label={label} value={value.trim()} onChange={onChange} options={[["", "No page"], ...pages, ...(isOther ? [[value.trim(), value.trim()] as [string, string]] : [])]} />;
}

function TrackingInput({ kind, label, where, value, onChange }: { kind: keyof TrackingIds; label: string; where: string; value: string; onChange: (value: string) => void }) {
  const isWrong = value.trim() !== "" && !readTrackingId(kind, value);
  // Owners often copy the whole piece of code. The id is taken out of it.
  return <Input label={`${label} (optional)`} value={value} onChange={(typed) => onChange(readTrackingId(kind, typed) || typed)} problem={isWrong ? `This does not look like the right id. Find it in ${where}` : undefined} hint={`Find it in ${where} You can also paste the whole code.`} />;
}
