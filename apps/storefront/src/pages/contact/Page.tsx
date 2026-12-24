import { whatsappLink } from "@shoppilot/shared";
import { WhatsappIcon } from "../../components/WhatsappIcon";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { PageBanner } from "../../components/PageBanner";
import { fetchStorefrontApi, requestStorefrontApi } from "../../lib/storefront";

type ContactSettings = {
  storeName: string;
  storeDescription: string;
  storeEmail: string;
  supportEmail: string;
  storePhone: string;
  storeAddress: string;
  country: string;
  currency?: string;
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
  useDocumentMeta({ title: "Contact us" });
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
        const payload = await fetchStorefrontApi<{ settings?: ContactSettings }>("/api/settings", {}, 0);
        const loadedSettings = payload?.settings;
        if (loadedSettings) {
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
  const whatsapp = whatsappLink(settings.socialLinks?.whatsapp, { currency: settings.currency, text: "Hello, I have a question." });
  const socialLinks = Object.entries(settings.socialLinks ?? {}).filter(([name, href]) => name !== "whatsapp" && /^https?:\/\//i.test(href));

  return (
    <>
      <PageBanner title="Contact us" />

      <section className="mx-auto grid max-w-[1500px] gap-10 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-10">
        <form onSubmit={submitContact} className="min-w-0">
          <h2 className="text-2xl font-semibold tracking-[-0.02em] text-slate-950">Send us a message</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">For order questions, add your order number. For product help, add the item name, size and colour.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required />
            <Field label="Email" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} required />
            <Field label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Category</span>
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="min-h-12 w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
                {["general", "orders", "shipping", "returns", "refunds", "payments", "products", "technical", "partnership", "other"].map((category) => <option key={category} value={category}>{formatCategory(category)}</option>)}
              </select>
            </label>
            <Field label="Subject" value={form.subject} onChange={(value) => setForm({ ...form, subject: value })} required className="sm:col-span-2" />
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Message</span>
              <textarea required minLength={10} maxLength={5000} rows={7} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} className="w-full resize-y rounded-md border border-slate-300 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
            </label>
          </div>
          {success ? <Status tone="green" text={success} /> : null}
          {error ? <Status tone="red" text={error} /> : null}
          <button disabled={isSaving} className="mt-6 min-h-12 w-full rounded-full bg-brand px-5 py-3 text-sm font-bold text-on-brand shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20 disabled:cursor-not-allowed disabled:translate-y-0 disabled:bg-slate-300 disabled:shadow-none">{isSaving ? "Sending..." : "Send message"}</button>
        </form>

        <aside className="h-fit border-t border-slate-200 pt-6 lg:sticky lg:top-24 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <h2 className="text-lg font-semibold text-slate-950">{settings.storeName} support</h2>
          {settings.storeDescription ? <p className="mt-2 text-sm leading-6 text-slate-600">{settings.storeDescription}</p> : null}
          <div className="mt-4 space-y-1 text-sm text-slate-700">
            {email ? <a href={`mailto:${email}`} className="block break-words py-2 font-semibold underline-offset-4 hover:underline">{email}</a> : null}
            {settings.storePhone ? <a href={`tel:${settings.storePhone.replace(/[^\d+]/g, "")}`} className="block break-words py-2 font-semibold underline-offset-4 hover:underline">{settings.storePhone}</a> : null}
            {settings.storeAddress ? <p className="py-2 leading-6">{settings.storeAddress}</p> : null}
            {settings.country ? <p className="py-2">{settings.country}</p> : null}
          </div>
          {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-slate-950 px-5 text-sm font-bold text-slate-950 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10"><WhatsappIcon />Chat on WhatsApp</a> : null}
          {socialLinks.length ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {socialLinks.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-slate-300 px-4 text-xs font-bold text-slate-700 transition hover:border-slate-950">{formatCategory(name)}</a>)}
            </div>
          ) : null}
          <Link to="/faqs" className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-slate-950 underline underline-offset-4">Read the FAQs</Link>
        </aside>
      </section>
    </>
  );
}

function Field({ label, value, onChange, type = "text", required = false, className = "" }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input required={required} minLength={required ? 2 : undefined} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="min-h-12 w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
    </label>
  );
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`mt-5 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-sm ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}

const formatCategory = (value: string) => value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
