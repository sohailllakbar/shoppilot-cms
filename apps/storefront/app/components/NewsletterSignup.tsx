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

  return (
    <form onSubmit={submitNewsletter} className="space-y-2">
      <div className={`grid gap-2 rounded-[999px] border p-1.5 shadow-[0_16px_38px_rgba(23,18,15,0.10)] sm:flex ${tone === "light" ? "border-white/20 bg-white/95" : "border-[#e4d8c7] bg-white"}`}>
        <label className="sr-only" htmlFor="newsletter-email">Email address</label>
        <input id="newsletter-email" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={placeholder} className="h-11 min-w-0 flex-1 rounded-full bg-transparent px-4 text-sm font-medium text-[#17120f] outline-none placeholder:font-normal placeholder:text-[#9a8b7b]" />
        <button disabled={isSaving} className="h-11 rounded-full bg-[#17120f] px-5 text-sm font-semibold tracking-normal text-white transition hover:bg-[#312821] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6b98f] disabled:bg-slate-400 sm:px-6">{isSaving ? "Sending..." : buttonText}</button>
      </div>
      {message ? <p className={`text-sm font-semibold ${tone === "light" ? "text-emerald-100" : "text-emerald-700"}`}>{message}</p> : null}
      {error ? <p className={`text-sm font-semibold ${tone === "light" ? "text-red-100" : "text-red-600"}`}>{error}</p> : null}
    </form>
  );
}
