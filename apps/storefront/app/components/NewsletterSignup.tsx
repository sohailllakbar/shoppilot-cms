"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { requestStorefrontApi } from "../lib/storefront";

type NewsletterSignupProps = {
  placeholder?: string;
  buttonText?: string;
  source?: string;
  tags?: string[];
  tone?: "light" | "dark";
};

export function NewsletterSignup({ placeholder = "Enter your email", buttonText = "Subscribe", source = "website_footer", tags = ["storefront"], tone = "dark" }: NewsletterSignupProps) {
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

  const fieldTone = tone === "light" ? "border-white/20 bg-white/95 shadow-[0_18px_45px_rgba(15,23,42,0.18)]" : "border-[#e4d8c7] bg-white shadow-[0_16px_38px_rgba(23,18,15,0.10)]";

  return (
    <form onSubmit={submitNewsletter} className="space-y-3">
      <div className={`rounded-[1.5rem] border p-2 ${fieldTone}`}>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <label className="sr-only" htmlFor="newsletter-email">Email address</label>
          <div className="flex min-h-12 items-center gap-3 rounded-2xl bg-slate-50 px-4 sm:bg-transparent">
            <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6h16v12H4z" />
                <path d="m4 7 8 6 8-6" />
              </svg>
            </span>
            <input id="newsletter-email" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={placeholder} className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#17120f] outline-none placeholder:font-medium placeholder:text-[#9a8b7b]" />
          </div>
          <button disabled={isSaving} className="min-h-12 rounded-2xl bg-[#17120f] px-5 text-sm font-bold tracking-normal text-white transition hover:bg-[#312821] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6b98f] disabled:bg-slate-400 sm:px-6">{isSaving ? "Sending..." : buttonText}</button>
        </div>
      </div>
      {message ? <p className={`rounded-2xl px-4 py-3 text-sm font-semibold ${tone === "light" ? "bg-emerald-400/15 text-emerald-100" : "bg-emerald-50 text-emerald-700"}`}>{message}</p> : null}
      {error ? <p className={`rounded-2xl px-4 py-3 text-sm font-semibold ${tone === "light" ? "bg-red-400/15 text-red-100" : "bg-red-50 text-red-600"}`}>{error}</p> : null}
    </form>
  );
}
