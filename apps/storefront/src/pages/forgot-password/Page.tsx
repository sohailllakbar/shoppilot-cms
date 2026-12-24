import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthField } from "../../components/AuthField";
import { PageBanner } from "../../components/PageBanner";
import { requestStorefrontApi } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function ForgotPasswordPage() {
  useDocumentMeta({ title: "Forgot password", noindex: true });
  const [email, setEmail] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      await requestStorefrontApi("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
      setSent(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to send the link");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <PageBanner title="Forgot password" />
      <div className="bg-white">
        <section className="mx-auto max-w-md px-4 py-8 sm:py-12">
          {sent ? (
            <p role="status" className="text-center text-sm leading-6 text-slate-600">
              If an account exists for <strong className="break-words text-slate-950">{email}</strong>, we have sent it a link to choose a new password. The link works for 30 minutes. Check your spam folder too.
            </p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <p className="text-sm leading-6 text-slate-500">Enter your account email and we will send you a link to choose a new password.</p>
              <AuthField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} required />
              {error ? <p role="alert" className="bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}
              <button disabled={isSaving} className="min-h-12 w-full rounded-full bg-brand px-5 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover disabled:bg-slate-300">
                {isSaving ? "Sending..." : "Send reset link"}
              </button>
            </form>
          )}
          <Link to="/account" className="mt-4 flex min-h-11 items-center justify-center text-sm font-semibold text-slate-600 underline underline-offset-4 hover:text-slate-950">Back to sign in</Link>
        </section>
      </div>
    </>
  );
}
