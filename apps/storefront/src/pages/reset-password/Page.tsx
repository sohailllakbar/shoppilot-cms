import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { AuthField } from "../../components/AuthField";
import { notifyCartUpdated } from "../../components/CartActionLink";
import { PageBanner } from "../../components/PageBanner";
import { notifyWishlistUpdated } from "../../components/WishlistActionLink";
import { clearCustomerToken, requestStorefrontApi } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function ResetPasswordPage() {
  useDocumentMeta({ title: "Choose a new password", noindex: true });
  // The emailed link carries the token after "#", so it never reaches a web server.
  const token = new URLSearchParams(useLocation().hash.slice(1)).get("token") ?? "";
  const [password, setPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      await requestStorefrontApi("/api/auth/reset-password", { method: "POST", body: JSON.stringify({ token, password }) });
      // The reset ends every earlier session, including one saved in this browser.
      clearCustomerToken();
      notifyCartUpdated();
      notifyWishlistUpdated();
      setDone(true);
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Unable to update the password");
    } finally {
      setIsSaving(false);
    }
  };

  const primary = "flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-5 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover disabled:bg-slate-300";

  return (
    <>
      <PageBanner title="New password" />
      <div className="bg-white">
        <section className="mx-auto max-w-md px-4 py-8 sm:py-12">
          {done ? (
            <div className="space-y-5 text-center">
              <p role="status" className="text-sm leading-6 text-slate-600">Your password is updated. Sign in with the new one.</p>
              <Link to="/account" className={primary}>Sign in</Link>
            </div>
          ) : !token ? (
            <div className="space-y-5 text-center">
              <p className="text-sm leading-6 text-slate-600">This reset link is incomplete. Request a new one and open it from the email.</p>
              <Link to="/forgot-password" className={primary}>Request a new link</Link>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <p className="text-sm leading-6 text-slate-500">Use at least 8 characters.</p>
              <AuthField label="New password" type="password" autoComplete="new-password" value={password} onChange={setPassword} required />
              {error ? (
                <p role="alert" className="bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  {error} <Link to="/forgot-password" className="underline">Get a new link</Link>
                </p>
              ) : null}
              <button disabled={isSaving} className={primary}>{isSaving ? "Saving..." : "Save new password"}</button>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
