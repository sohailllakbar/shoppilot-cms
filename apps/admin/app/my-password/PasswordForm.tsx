import { useState, type FormEvent } from "react";
import { useAdminToast } from "../components/AdminToast";
import { FormSection } from "../components/formParts";
import { primaryButton } from "../components/listParts";
import { Input, Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { setAuth, type AuthUser } from "../lib/auth";
import { deviceName } from "../lib/phoneNews";

const empty = { currentPassword: "", password: "", again: "" };

export function PasswordForm({ onChanged }: { onChanged: () => void }) {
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
      const { data } = await apiFetch<{ token: string; user: AuthUser }>("/api/auth/password", { method: "PATCH", body: JSON.stringify({ currentPassword: form.currentPassword, password: form.password, device: deviceName() }) });
      if (data) setAuth(data.token, data.user);
      setForm(empty);
      toast.success("Your password was changed.");
      onChanged();
    } catch (cause) {
      setError(getApiErrorMessage(cause, "Your password could not be changed. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const type = isShown ? "text" : "password";
  return (
    <FormSection title="Password" text="With a new one, other phones and computers where you are signed in have to sign in again.">
      <form onSubmit={(event) => void save(event)} noValidate className="space-y-5">
        <Input label="Password you have now" type={type} autoComplete="current-password" value={form.currentPassword} onChange={set("currentPassword")} />
        <Input label="New password" hint="At least 8 characters. A few words together are easy to remember and hard to guess." type={type} autoComplete="new-password" value={form.password} onChange={set("password")} />
        <Input label="New password again" type={type} autoComplete="new-password" value={form.again} onChange={set("again")} />
        <Toggle label="Show what I type" checked={isShown} onChange={setIsShown} />
        {error ? <p role="alert" className="text-sm font-semibold leading-6 text-red-300">{error}</p> : null}
        <button type="submit" disabled={isSaving} className={`${primaryButton} w-full disabled:opacity-60 sm:w-auto`}>{isSaving ? "Saving…" : "Change my password"}</button>
      </form>
    </FormSection>
  );
}
