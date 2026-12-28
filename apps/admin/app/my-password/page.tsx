"use client";

import { useState, type FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, PageHead, primaryButton } from "../components/listParts";
import { Input, Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getImpersonatorSession, setAuth, type AuthUser } from "../lib/auth";

const empty = { currentPassword: "", password: "", again: "" };

export default function MyPasswordPage() {
  const toast = useAdminToast();
  const [form, setForm] = useState(empty);
  const [isShown, setIsShown] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (field: keyof typeof empty) => (value: string) => setForm((current) => ({ ...current, [field]: value }));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const problem = !form.currentPassword ? "Please type the password you have now." : form.password.length < 8 ? "The new password needs at least 8 characters." : form.password !== form.again ? "The two new passwords are not the same." : "";
    setError(problem);
    if (problem) return;

    setIsSaving(true);
    try {
      const { data } = await apiFetch<{ token: string; user: AuthUser }>("/api/auth/password", { method: "PATCH", body: JSON.stringify({ currentPassword: form.currentPassword, password: form.password }) });
      if (data) setAuth(data.token, data.user);
      setForm(empty);
      toast.success("Your password was changed.");
    } catch (cause) {
      setError(getApiErrorMessage(cause, "Your password could not be changed. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-xl space-y-6 px-4 py-6 sm:py-8">
          <PageHead title="Change my password">Other phones and computers where you are signed in have to sign in again.</PageHead>
          <div className={listFrame}>
            {getImpersonatorSession() ? (
              <p className="p-4 text-sm leading-6 text-amber-300 sm:p-5">You are looking at this store as somebody else. Only they can change their password.</p>
            ) : (
              <form onSubmit={(event) => void save(event)} noValidate className="space-y-5 p-4 sm:p-5">
                <Input label="Password you have now" type={isShown ? "text" : "password"} autoComplete="current-password" value={form.currentPassword} onChange={set("currentPassword")} />
                <Input label="New password" hint="At least 8 characters. A few words together are easy to remember and hard to guess." type={isShown ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={set("password")} />
                <Input label="New password again" type={isShown ? "text" : "password"} autoComplete="new-password" value={form.again} onChange={set("again")} />
                <Toggle label="Show what I type" checked={isShown} onChange={setIsShown} />
                {error ? <p role="alert" className="text-sm font-semibold leading-6 text-red-300">{error}</p> : null}
                <button type="submit" disabled={isSaving} className={`${primaryButton} w-full disabled:opacity-60`}>
                  {isSaving ? "Saving…" : "Change my password"}
                </button>
              </form>
            )}
          </div>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
