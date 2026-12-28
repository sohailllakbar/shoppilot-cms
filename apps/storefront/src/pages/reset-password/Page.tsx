import { t } from "@shoppilot/shared";
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { AuthFrame } from "../../components/AuthFrame";
import { notifyCartUpdated } from "../../lib/bagEvents";
import { Notice, TextField } from "../../components/TextField";
import { refreshWishlist } from "../../lib/wishlist";
import { clearCustomerToken, requestStorefrontApi } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function ResetPasswordPage() {
  useDocumentMeta({ title: t("Choose a new password"), noindex: true });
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
      void refreshWishlist();
      setDone(true);
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : t("We could not save the password. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const title = done ? t("Your password is new") : token ? t("Choose a new password") : t("This link is not complete");
  const text = done ? t("Sign in with the new one.") : token ? undefined : t("Ask for a new link, and open it from the email.");

  return (
    <AuthFrame title={title} text={text}>
      {done || !token ? (
        <Link to={done ? "/account" : "/forgot-password"} className="btn btn-primary w-full">{done ? t("Sign in") : t("Ask for a new link")}</Link>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <TextField label={t("New password")} type="password" autoComplete="new-password" value={password} onChange={setPassword} hint={t("At least 8 characters.")} required />
          {error ? <Notice tone="bad">{error} <Link to="/forgot-password" className="underline underline-offset-4">{t("Get a new link")}</Link></Notice> : null}
          <button disabled={isSaving} className="btn btn-primary w-full">{isSaving ? t("Saving…") : t("Save the new password")}</button>
        </form>
      )}
    </AuthFrame>
  );
}
