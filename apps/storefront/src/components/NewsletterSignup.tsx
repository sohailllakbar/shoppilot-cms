import { t } from "@shoppilot/shared";
import { useState } from "react";
import type { FormEvent } from "react";
import { requestStorefrontApi } from "../lib/storefront";

type NewsletterSignupProps = {
  placeholder?: string;
  buttonText?: string;
  source?: string;
  tags?: string[];
  tone?: "light" | "dark";
  /** Keeps the button under the field, for narrow columns such as the footer. */
  stacked?: boolean;
};

export function NewsletterSignup({ placeholder = t("Enter your email"), buttonText = t("Subscribe"), source = "website_footer", tags = ["storefront"], tone = "dark", stacked = false }: NewsletterSignupProps) {
  const [email, setEmail] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submitNewsletter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await requestStorefrontApi("/api/newsletter/subscribe", {
        method: "POST",
        body: JSON.stringify({
          email,
          source,
          acceptsMarketing: true,
          interests: [],
          tags
        })
      });
      setMessage(t("You are on the list."));
      setEmail("");
    } catch (newsletterError) {
      setError(newsletterError instanceof Error ? newsletterError.message : t("Unable to subscribe"));
    } finally {
      setIsSaving(false);
    }
  };

  // "light" sits on a dark background, "dark" on a light one.
  const buttonTone = tone === "light" ? "border-white bg-white text-slate-950 hover:bg-transparent hover:text-white" : "btn-primary";

  return (
    <form onSubmit={submitNewsletter} className="space-y-3">
      <div className={`grid gap-2 ${stacked ? "" : "sm:grid-cols-[minmax(0,1fr)_auto]"}`}>
        <label className="sr-only" htmlFor="newsletter-email">{t("Email address")}</label>
        <input id="newsletter-email" required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={placeholder} className="min-h-[3.25rem] w-full min-w-0 rounded-control border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none placeholder:text-slate-500 focus:border-slate-950 focus:ring-1 focus:ring-slate-950 sm:text-sm" />
        <button disabled={isSaving} className={`btn disabled:opacity-60 ${buttonTone}`}>{isSaving ? t("Sending...") : buttonText}</button>
      </div>
      {message ? <p role="status" className={`rounded-box px-4 py-3 text-sm font-medium ${tone === "light" ? "bg-emerald-400/15 text-emerald-100" : "bg-emerald-50 text-emerald-800"}`}>{message}</p> : null}
      {error ? <p role="alert" className={`rounded-box px-4 py-3 text-sm font-medium ${tone === "light" ? "bg-red-400/15 text-red-100" : "bg-red-50 text-red-700"}`}>{error}</p> : null}
    </form>
  );
}
