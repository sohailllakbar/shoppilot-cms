import { t } from "@shoppilot/shared";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthFrame } from "../../components/AuthFrame";
import { Notice, TextField } from "../../components/TextField";
import { requestStorefrontApi } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Say } from "../../components/Say";

export default function ForgotPasswordPage() {
  useDocumentMeta({ title: t("Forgot password"), noindex: true });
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
      setError(requestError instanceof Error ? requestError.message : t("We could not send the link. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AuthFrame title={sent ? t("Look in your email") : t("Forgot your password?")} text={sent ? undefined : t("It happens. Tell us your email, and we send you a link to choose a new one.")}>
      {sent ? (
        <p role="status" className="text-[15px] leading-6 text-slate-600">
          <Say text="If there is an account for {email}, a link is on its way." parts={{ email: <strong className="break-words font-medium text-slate-950">{email}</strong> }} /> {t("It works for 30 minutes. Nothing there? Look in your spam folder too.")}
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <TextField label={t("Email")} type="email" autoComplete="email" value={email} onChange={setEmail} required />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <button disabled={isSaving} className="btn btn-primary w-full">{isSaving ? t("Sending…") : t("Send the link")}</button>
        </form>
      )}
      <p className="mt-4 text-center"><Link to="/account" className="link-quiet underline">{t("Back to sign in")}</Link></p>
    </AuthFrame>
  );
}
