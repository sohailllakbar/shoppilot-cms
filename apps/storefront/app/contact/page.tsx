"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { StorefrontShell } from "../components/StorefrontHeader";
import { apiBaseUrl, requestStorefrontApi } from "../lib/storefront";

type ContactSettings = {
  storeName: string;
  storeDescription: string;
  storeEmail: string;
  supportEmail: string;
  storePhone: string;
  storeAddress: string;
  country: string;
  socialLinks?: Record<string, string>;
};

const fallbackSettings: ContactSettings = {
  storeName: "Store",
  storeDescription: "Curated products and customer support for a smoother shopping experience.",
  storeEmail: "",
  supportEmail: "",
  storePhone: "",
  storeAddress: "",
  country: "",
  socialLinks: {}
};

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
    category: "general"
  });
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [settings, setSettings] = useState<ContactSettings>(fallbackSettings);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/settings`);
        const payload = await response.json();
        const loadedSettings = payload?.data?.settings;
        if (payload?.success && loadedSettings) {
          setSettings({ ...fallbackSettings, ...loadedSettings, socialLinks: loadedSettings.socialLinks ?? {} });
        }
      } catch {
        setSettings((current) => current);
      }
    };

    void loadSettings();
  }, []);

  const submitContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccess("");
    setError("");
    try {
      await requestStorefrontApi("/api/contact/messages", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          type: "contact",
          priority: "normal",
          source: "website_contact_form"
        })
      });
      setSuccess("Message sent successfully. Our team will review it soon.");
      setForm({ name: "", email: "", phone: "", subject: "", message: "", category: "general" });
    } catch (contactError) {
      setError(contactError instanceof Error ? contactError.message : "Unable to send message");
    } finally {
      setIsSaving(false);
    }
  };

  const email = settings.supportEmail || settings.storeEmail;
  const socialLinks = Object.entries(settings.socialLinks ?? {}).filter(([, href]) => Boolean(href));

  return (
    <StorefrontShell label="Contact">
      <section className="border-b border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,_rgba(244,238,228,0.82),_transparent_34%),white]">
        <div className="mx-auto max-w-[1500px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Customer care</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl lg:text-6xl">How can we help?</h1>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">Questions about products, orders, delivery, returns, or sizing? Send a clear message and the store team can reply with the right support.</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1500px] gap-7 px-4 py-8 sm:px-6 sm:py-12 lg:px-10 xl:grid-cols-[minmax(0,1fr)_420px] xl:gap-8 xl:py-14">
        <form onSubmit={submitContact} className="rounded-[2rem] border border-[#e8dfd2] bg-white p-5 shadow-[0_24px_65px_-44px_rgba(15,23,42,0.45)] sm:p-8 lg:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Send a message</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-4xl">Tell us what you need</h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">Include order numbers, product names, sizes, or delivery details where useful.</p>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <Field label="Name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required />
            <Field label="Email" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} required />
            <Field label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Category</span>
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
                {["general", "orders", "shipping", "returns", "refunds", "payments", "products", "technical", "partnership", "other"].map((category) => <option key={category} value={category}>{formatCategory(category)}</option>)}
              </select>
            </label>
            <Field label="Subject" value={form.subject} onChange={(value) => setForm({ ...form, subject: value })} required className="sm:col-span-2" />
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Message</span>
              <textarea required minLength={10} maxLength={5000} rows={7} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} className="w-full resize-y rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
            </label>
          </div>
          {success ? <Status tone="green" text={success} /> : null}
          {error ? <Status tone="red" text={error} /> : null}
          <button disabled={isSaving} className="mt-6 min-h-12 w-full rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20 disabled:cursor-not-allowed disabled:translate-y-0 disabled:bg-slate-300 disabled:shadow-none">{isSaving ? "Sending..." : "Send message"}</button>
        </form>

        <aside className="h-fit space-y-4 xl:sticky xl:top-24">
          <div className="rounded-3xl border border-[#e8dfd2] bg-[#fbfaf8] p-5 shadow-[0_20px_55px_-44px_rgba(15,23,42,0.42)] sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{settings.storeName}</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Store support</h2>
            {settings.storeDescription ? <p className="mt-4 text-sm leading-7 text-slate-600">{settings.storeDescription}</p> : null}
            <div className="mt-6 space-y-3 text-sm font-semibold text-slate-700">
              {email ? <a href={`mailto:${email}`} className="block min-h-12 break-words rounded-2xl border border-[#e8dfd2] bg-white p-3.5 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">{email}</a> : null}
              {settings.storePhone ? <a href={`tel:${settings.storePhone.replace(/[^\d+]/g, "")}`} className="block min-h-12 break-words rounded-2xl border border-[#e8dfd2] bg-white p-3.5 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">{settings.storePhone}</a> : null}
              {settings.storeAddress ? <p className="rounded-2xl border border-[#e8dfd2] bg-white p-3.5 leading-6">{settings.storeAddress}</p> : null}
              {settings.country ? <p className="rounded-2xl border border-[#e8dfd2] bg-white p-3.5">{settings.country}</p> : null}
            </div>
            {socialLinks.length ? (
              <div className="mt-6 flex flex-wrap gap-2.5">
                {socialLinks.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#ddd3c5] bg-white px-3 py-2 text-xs font-bold uppercase text-slate-600 transition hover:border-slate-950 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">{formatCategory(name)}</a>)}
              </div>
            ) : null}
          </div>
          <div className="rounded-3xl border border-slate-800 bg-slate-950 p-5 text-white shadow-[0_24px_60px_-42px_rgba(15,23,42,0.75)] sm:p-7">
            <h2 className="text-xl font-semibold tracking-tight">Faster support tips</h2>
            <div className="mt-5 space-y-3 text-sm leading-6 text-white/75">
              <p className="rounded-2xl border border-white/10 bg-white/10 p-4">For order questions, include your order number so we can help faster.</p>
              <p className="rounded-2xl border border-white/10 bg-white/10 p-4">For product help, share the item name, preferred size, and color.</p>
            </div>
          </div>
        </aside>
      </section>
    </StorefrontShell>
  );
}

function Field({ label, value, onChange, type = "text", required = false, className = "" }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input required={required} minLength={required ? 2 : undefined} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
    </label>
  );
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`mt-5 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-sm ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}

const formatCategory = (value: string) => value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
