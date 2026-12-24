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

export function NewsletterSignup({ placeholder = "Enter your email", buttonText = "Subscribe", source = "website_footer", tags = ["storefront"], tone = "dark", stacked = false }: NewsletterSignupProps) {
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
      setMessage("You are on the list.");
      setEmail("");
    } catch (newsletterError) {
      setError(newsletterError instanceof Error ? newsletterError.message : "Unable to subscribe");
    } finally {
      setIsSaving(false);
    }
  };

  // "light" sits on a dark background, "dark" on a light one.
  const buttonTone = tone === "light" ? "border-white bg-transparent text-white hover:bg-white hover:text-[#17120f]" : "border-[#17120f] bg-[#17120f] text-white hover:bg-[#312821]";

  return (
    <form onSubmit={submitNewsletter} className="space-y-3">
      <div className={`grid gap-2 ${stacked ? "" : "sm:grid-cols-[minmax(0,1fr)_auto]"}`}>
        <label className="sr-only" htmlFor="newsletter-email">Email address</label>
        <input id="newsletter-email" required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={placeholder} className="min-h-12 w-full min-w-0 rounded-full border border-slate-300 bg-white px-5 text-base text-[#17120f] outline-none placeholder:text-slate-500 focus:border-[#17120f] focus:ring-2 focus:ring-[#d6b98f] sm:text-sm" />
        <button disabled={isSaving} className={`min-h-12 rounded-full border px-8 text-sm font-bold uppercase tracking-[0.08em] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6b98f] disabled:opacity-60 ${buttonTone}`}>{isSaving ? "Sending..." : buttonText}</button>
      </div>
      {message ? <p className={`rounded-2xl px-4 py-3 text-sm font-semibold ${tone === "light" ? "bg-emerald-400/15 text-emerald-100" : "bg-emerald-50 text-emerald-700"}`}>{message}</p> : null}
      {error ? <p className={`rounded-2xl px-4 py-3 text-sm font-semibold ${tone === "light" ? "bg-red-400/15 text-red-100" : "bg-red-50 text-red-600"}`}>{error}</p> : null}
    </form>
  );
}
