"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { primaryButton, Problem } from "../components/listParts";
import { Input } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { type AuthUser, clearAuth, getStoredUser, getToken, isAdminUser, setAuth } from "../lib/auth";

type LoginResponse = {
  token: string;
  user: AuthUser;
};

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

  const resolveRedirect = (user: AuthUser) =>
    explicitNextPath ? nextPath : defaultPathForRole(user.role);

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (token && isAdminUser(user)) router.replace(resolveRedirect(user));
  }, [nextPath, router]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    // A browser that fills in both by itself may tell us only now.
    if (!email.trim() || !password) return setError("Please type your email and your password.");
    setError("");
    setIsSubmitting(true);

    try {
      const response = await apiFetch<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
        token: null
      });

      if (!response.data?.token || !isAdminUser(response.data.user)) {
        clearAuth();
        setError("This account is for the store itself, not for the admin. Please sign in with the account of a shop.");
        return;
      }

      setAuth(response.data.token, response.data.user);
      router.replace(resolveRedirect(response.data.user));
    } catch (loginError) {
      setError(getApiErrorMessage(loginError, "Signing in did not work. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-page px-4 py-10 [background-image:var(--admin-picture)]">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex items-center justify-center gap-3">
          <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-500 text-base font-black text-zinc-950">SP</span>
          <span className="text-xl font-bold text-strong">ShopPilot</span>
        </div>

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

        <p className="mt-6 text-center text-sm leading-6 text-zinc-400">Forgot your password? The person who set up your store can give you a new one.</p>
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
