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
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Customer care</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">How can we help?</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-500">Questions about products, orders, delivery, returns, or sizing? Send a clear message and the store team can reply with the right support.</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1200px] gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-10">
        <form onSubmit={submitContact} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Send a message</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">Tell us what you need</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Include order numbers, product names, sizes, or delivery details where useful.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required />
            <Field label="Email" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} required />
            <Field label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Category</span>
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
                {["general", "orders", "shipping", "returns", "refunds", "payments", "products", "technical", "partnership", "other"].map((category) => <option key={category} value={category}>{formatCategory(category)}</option>)}
              </select>
            </label>
            <Field label="Subject" value={form.subject} onChange={(value) => setForm({ ...form, subject: value })} required className="sm:col-span-2" />
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Message</span>
              <textarea required minLength={10} maxLength={5000} rows={7} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
            </label>
          </div>
          {success ? <Status tone="green" text={success} /> : null}
          {error ? <Status tone="red" text={error} /> : null}
          <button disabled={isSaving} className="mt-5 h-12 w-full rounded-full bg-slate-950 px-4 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300">{isSaving ? "Sending..." : "Send message"}</button>
        </form>

        <aside className="h-fit space-y-4">
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{settings.storeName}</p>
            <h2 className="mt-2 text-xl font-semibold text-slate-950">Store support</h2>
            {settings.storeDescription ? <p className="mt-3 text-sm leading-6 text-slate-500">{settings.storeDescription}</p> : null}
            <div className="mt-5 space-y-3 text-sm font-semibold text-slate-700">
              {email ? <a href={`mailto:${email}`} className="block rounded-xl bg-slate-50 p-3 transition hover:bg-slate-100">{email}</a> : null}
              {settings.storePhone ? <a href={`tel:${settings.storePhone.replace(/[^\d+]/g, "")}`} className="block rounded-xl bg-slate-50 p-3 transition hover:bg-slate-100">{settings.storePhone}</a> : null}
              {settings.storeAddress ? <p className="rounded-xl bg-slate-50 p-3 leading-6">{settings.storeAddress}</p> : null}
              {settings.country ? <p className="rounded-xl bg-slate-50 p-3">{settings.country}</p> : null}
            </div>
            {socialLinks.length ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {socialLinks.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold uppercase text-slate-600 transition hover:border-slate-950 hover:text-slate-950">{formatCategory(name)}</a>)}
              </div>
            ) : null}
          </div>
          <div className="rounded-[1.5rem] border border-slate-200 bg-slate-950 p-5 text-white shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold">Faster support tips</h2>
            <div className="mt-4 space-y-3 text-sm text-white/70">
              <p className="rounded-xl bg-white/10 p-3">For order questions, include your order number so we can help faster.</p>
              <p className="rounded-xl bg-white/10 p-3">For product help, share the item name, preferred size, and color.</p>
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
      <input required={required} minLength={required ? 2 : undefined} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
    </label>
  );
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`mt-5 rounded-xl border px-4 py-3 text-sm font-semibold ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}

const formatCategory = (value: string) => value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
