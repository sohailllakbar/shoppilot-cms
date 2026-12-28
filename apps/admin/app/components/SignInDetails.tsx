"use client";

import { useState } from "react";
import { RowButton } from "./simpleForm";

type SignInDetailsProps = {
  name: string;
  email: string;
  password: string;
  emailed: boolean;
  /** The first line of the message, after "Hello Sana, ". */
  about?: string;
  /** Without it, the box stays. */
  onClose?: () => void;
};

/** Shown once: the password is not kept anywhere in a form that can be read again. */
export function SignInDetails({ name, email, password, emailed, about = "here is your sign-in for our store.", onClose }: SignInDetailsProps) {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const address = `${window.location.origin}/login`;
  const copy = () => void navigator.clipboard.writeText(`Hello ${name}, ${about}\n\nPage: ${address}\nEmail: ${email}\nPassword: ${password}\n\nPlease choose your own password after you sign in.`).then(() => setCopied("yes"), () => setCopied("no"));
  const rows: Array<[label: string, value: string]> = [["Page", address], ["Email", email], ["Password", password]];

  return (
    <section aria-label={`Sign-in for ${name}`} role="status" className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-5">
      <h2 className="break-words text-xl font-semibold text-strong">Sign-in for {name}</h2>
      <p className="mt-2 text-sm leading-6 text-emerald-100">{emailed ? "We sent it by email too. " : "Send it to them now, for example on WhatsApp. "}You see this password only once.</p>
      <dl className="mt-4 space-y-3 rounded-2xl bg-zinc-950 p-4">
        {rows.map(([label, value]) => (
          <div key={label} className="sm:flex sm:gap-4">
            <dt className="text-sm text-zinc-400 sm:w-24 sm:shrink-0">{label}</dt>
            <dd className={`select-all break-all text-base text-strong ${label === "Password" ? "font-mono font-semibold" : ""}`}>{value}</dd>
          </div>
        ))}
      </dl>
      {copied === "no" ? <p role="alert" className="mt-3 text-sm leading-6 text-amber-200">Your browser did not let us copy. Please select the text above.</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400">{copied === "yes" ? "Copied" : "Copy as a message"}</button>
        {onClose ? <RowButton onClick={onClose}>I have sent it</RowButton> : null}
      </div>
    </section>
  );
}
