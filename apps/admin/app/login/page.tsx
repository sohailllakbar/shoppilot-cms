"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAdminToast } from "../components/AdminToast";
import { CodeInput } from "../components/CodeInput";
import { primaryButton, Problem } from "../components/listParts";
import { Input, RowButton } from "../components/simpleForm";
import { ApiClientError, apiFetch, getApiErrorMessage } from "../lib/api";
import { type AuthUser, clearAuth, getStoredUser, getToken, isAdminUser, setAuth } from "../lib/auth";
import { deviceName } from "../lib/phoneNews";

type SignedIn = { token: string; user: AuthUser; spareCodesLeft?: number };
/** With a second step the right password brings only a ticket, and then a code from the phone is needed. */
type LoginResponse = SignedIn | { needsCode: true; ticket: string };

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-page" />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const explicitNextPath = searchParams.get("next");
  const nextPath = sanitizeNextPath(explicitNextPath);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ticket, setTicket] = useState("");
  const [code, setCode] = useState("");
  const [isSpare, setIsSpare] = useState(false);
  const codeInput = useRef<HTMLInputElement>(null);
  const toast = useAdminToast();

  const resolveRedirect = (user: AuthUser) =>
    explicitNextPath ? nextPath : defaultPathForRole(user.role);

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (token && isAdminUser(user)) router.replace(resolveRedirect(user));
  }, [nextPath, router]);

  const enter = (session: SignedIn | null | undefined) => {
    if (!session?.token || !isAdminUser(session.user)) {
      clearAuth();
      return setError("This account is for the store itself, not for the admin. Please sign in with the account of a shop.");
    }
    setAuth(session.token, session.user);
    router.replace(resolveRedirect(session.user));
  };

  const askForCode = (next: string) => {
    setTicket(next);
    setCode("");
    setIsSpare(false);
    setError("");
  };

  useEffect(() => {
    if (ticket) codeInput.current?.focus();
  }, [ticket, isSpare]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    // A browser that fills in both by itself may tell us only now.
    if (!email.trim() || !password) return setError("Please type your email and your password.");
    setError("");
    setIsSubmitting(true);

    try {
      const response = await apiFetch<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password, device: deviceName() }),
        token: null
      });

      if (response.data && "ticket" in response.data) return askForCode(response.data.ticket);
      enter(response.data);
    } catch (loginError) {
      setError(getApiErrorMessage(loginError, "Signing in did not work. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const sendCode = async (typed = code) => {
    if (isSubmitting) return;
    if (typed.trim().length < 6) return setError(isSpare ? "Please type a spare code." : "Please type the 6 numbers from your code app.");
    setError("");
    setIsSubmitting(true);
    try {
      const { data } = await apiFetch<SignedIn>("/api/auth/login/code", { method: "POST", body: JSON.stringify({ ticket, code: typed.trim(), device: deviceName() }), token: null });
      enter(data);
      if (isSpare && data?.spareCodesLeft !== undefined) toast.info(`${data.spareCodesLeft} spare ${data.spareCodesLeft === 1 ? "code" : "codes"} left. You can make new ones under Password and safety.`);
    } catch (codeError) {
      setCode("");
      setError(getApiErrorMessage(codeError, "Signing in did not work. Please try again."));
      if (codeError instanceof ApiClientError && codeError.status === 401) setTicket("");
      else codeInput.current?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };

  // The six numbers are complete: nobody needs to press a button for that.
  const typeCode = (typed: string) => {
    setCode(typed);
    if (!isSpare && typed.length === 6 && typed !== code) void sendCode(typed);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-page px-4 py-10 [background-image:var(--admin-picture)]">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex items-center justify-center gap-3">
          <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-500 text-base font-black text-zinc-950">SP</span>
          <span className="text-xl font-bold text-strong">ShopPilot</span>
        </div>

        {ticket ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendCode();
            }}
            noValidate
            className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-8"
          >
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-strong">One more step</h1>
              <p className="mt-2 text-base leading-7 text-zinc-400">{isSpare ? "Take one of your spare codes." : "Open the code app on your phone and look for ShopPilot."}</p>
            </div>
            <CodeInput
              inputRef={codeInput}
              value={code}
              onChange={typeCode}
              isSpare={isSpare}
              onSpare={(next) => {
                setIsSpare(next);
                setCode("");
                setError("");
              }}
            />
            {error ? <Problem>{error}</Problem> : null}
            <div className="flex gap-2">
              <button type="submit" disabled={isSubmitting} className={`${primaryButton} flex-1 disabled:opacity-60`}>{isSubmitting ? "Signing in…" : "Sign in"}</button>
              <RowButton disabled={isSubmitting} onClick={() => askForCode("")}>Back</RowButton>
            </div>
          </form>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-8">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-strong">Welcome back</h1>
              <p className="mt-2 text-base leading-7 text-zinc-400">Sign in to run your shop.</p>
            </div>
            <Input label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
            <div className="relative">
              <Input label="Password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={setPassword} />
              <button type="button" aria-pressed={showPassword} onClick={() => setShowPassword((isShown) => !isShown)} className="absolute right-0 top-0 -mt-3 min-h-11 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">{showPassword ? "Hide it" : "Show it"}</button>
            </div>
            {error ? <Problem>{error}</Problem> : null}
            <button type="submit" disabled={isSubmitting} className={`${primaryButton} w-full disabled:opacity-60`}>{isSubmitting ? "Signing in…" : "Sign in"}</button>
          </form>
        )}

        <p className="mt-6 text-center text-sm leading-6 text-zinc-400">{ticket ? "No phone and no spare codes? An owner of the shop, or the person who set it up, can help you in." : "Forgot your password? The person who set up your store can give you a new one."}</p>
      </div>
    </main>
  );
}

function sanitizeNextPath(value: string | null) {
  // One leading slash only: browsers read "//site" and "/\\site" as another website.
  if (!value || !/^\/(?![/\\])/.test(value)) return "/dashboard";
  return value;
}

function defaultPathForRole(role: string) {
  return role === "platform_admin" ? "/platform/stores" : "/dashboard";
}
