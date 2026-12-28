import { ltr, t, whatsappLink } from "@shoppilot/shared";
import { WhatsappIcon } from "../../components/WhatsappIcon";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { LineIcon, type LineIconName } from "../../components/LineIcon";
import { PageBanner } from "../../components/PageBanner";
import { Notice, SelectField, TextField } from "../../components/TextField";
import { fetchStorefrontApi, requestStorefrontApi, shopEmail } from "../../lib/storefront";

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
  storeDescription: "",
  storeEmail: "",
  supportEmail: "",
  storePhone: "",
  storeAddress: "",
  country: "",
  socialLinks: {}
};

export default function ContactPage() {
  useDocumentMeta({ title: t("Contact us") });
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
      setSuccess(t("Your message is on its way to us. We will write back as soon as we can."));
      setForm({ name: "", email: "", phone: "", subject: "", message: "", category: "general" });
    } catch (contactError) {
      setError(contactError instanceof Error ? contactError.message : t("We could not send your message. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const set = (field: keyof typeof form) => (value: string) => setForm((current) => ({ ...current, [field]: value }));
  const email = shopEmail(settings);
  const address = [settings.storeAddress, settings.country].filter(Boolean).join(", ");
  const whatsapp = whatsappLink(settings.socialLinks?.whatsapp, { currency: settings.currency, text: t("Hello, I have a question.") });
  const socialLinks = Object.entries(settings.socialLinks ?? {}).filter(([name, href]) => name !== "whatsapp" && /^https?:\/\//i.test(href));

  return (
    <>
      <PageBanner title={t("Contact us")} description={t("A question about a product or an order? Write to us.")} />

      <section className="mx-auto grid max-w-[1080px] gap-12 px-4 pb-14 pt-4 sm:px-6 sm:pb-20 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
        <form onSubmit={submitContact} className="min-w-0 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label={t("Full name")} autoComplete="name" value={form.name} onChange={set("name")} minLength={2} required />
            <TextField label={t("Email")} type="email" autoComplete="email" value={form.email} onChange={set("email")} required />
            <TextField label={t("Phone (optional)")} type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} />
            <SelectField label={t("What is it about?")} value={form.category} onChange={set("category")} options={topics.map(([value, label]) => [value, t(label)] as const)} />
          </div>
          <TextField label={t("Subject")} value={form.subject} onChange={set("subject")} minLength={2} missing={t("Please write a few words about your question.")} required />
          <TextField label={t("Your message")} value={form.message} onChange={set("message")} rows={7} minLength={10} maxLength={5000} missing={t("Please write your message.")} hint={t("About an order? Add its number. About a product? Add its name, size and colour.")} required />
          {success ? <Notice tone="good">{success}</Notice> : null}
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <button disabled={isSaving} className="btn btn-primary w-full sm:w-auto sm:px-12">{isSaving ? t("Sending…") : t("Send")}</button>
        </form>

        <aside className="h-fit rounded-box bg-soft p-5 sm:p-7 lg:sticky lg:top-[calc(var(--header-height,5rem)+1.5rem)]">
          <h2 className="heading text-xl">{t("Other ways to reach us")}</h2>
          <ul className="mt-4 space-y-1 text-[15px] text-slate-950">
            {settings.storePhone ? <Way icon="phone"><a href={`tel:${settings.storePhone.replace(/[^\d+]/g, "")}`} className={wayLink}>{ltr(settings.storePhone)}</a></Way> : null}
            {email ? <Way icon="mail"><a href={`mailto:${email}`} className={wayLink}>{email}</a></Way> : null}
            {address ? <Way icon="pin"><span className="py-2.5 leading-6">{address}</span></Way> : null}
            <Way icon="help"><Link to="/faqs" className={wayLink}>{t("Answers to common questions")}</Link></Way>
          </ul>
          {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-5 w-full"><WhatsappIcon />{t("Chat on WhatsApp")}</a> : null}
          {socialLinks.length ? (
            <p className="mt-4 flex flex-wrap gap-x-5">
              {socialLinks.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="link-quiet underline">{socialName(name)}</a>)}
            </p>
          ) : null}
        </aside>
      </section>
    </>
  );
}

const wayLink = "min-w-0 break-words py-2.5 leading-6 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950";

function Way({ icon, children }: { icon: LineIconName; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <LineIcon name={icon} className="mt-3 h-5 w-5 shrink-0 text-slate-600" />
      {children}
    </li>
  );
}

const topics = [["general", "A question"], ["orders", "My order"], ["shipping", "Delivery"], ["returns", "A return or an exchange"], ["refunds", "Money back"], ["payments", "Payment"], ["products", "A product or a size"], ["technical", "A problem with the website"], ["partnership", "Working together"], ["other", "Something else"]] as const;
const socialName = (name: string) => (name === "twitter" ? "X" : name === "linkedin" ? "LinkedIn" : name === "youtube" ? "YouTube" : name === "tiktok" ? "TikTok" : name.charAt(0).toUpperCase() + name.slice(1));
