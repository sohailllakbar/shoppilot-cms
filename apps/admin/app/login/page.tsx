"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiFetch } from "../lib/api";
import { type AuthUser, clearAuth, getStoredUser, getToken, isAdminUser, setAuth } from "../lib/auth";

type LoginResponse = {
  token: string;
  user: AuthUser;
};

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginShellFallback />}>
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await apiFetch<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
        token: null
      });

      if (!response.data?.token || !isAdminUser(response.data.user)) {
        clearAuth();
        setError("You do not have permission to access admin dashboard");
        return;
      }

      setAuth(response.data.token, response.data.user);
      router.replace(resolveRedirect(response.data.user));
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Login failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07020f] text-zinc-100">
      <section className="mx-auto grid min-h-screen w-full max-w-[1440px] overflow-hidden border-x border-zinc-900 bg-[#0d031b] lg:grid-cols-[minmax(420px,0.92fr)_minmax(520px,1.08fr)]">
        <div className="hidden min-h-screen border-r border-zinc-800 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_36%),linear-gradient(135deg,#090313_0%,#120522_100%)] px-10 py-9 text-white lg:flex lg:flex-col">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-zinc-950 text-base font-bold text-emerald-300 shadow-sm">
              SP
            </div>
            <div>
              <p className="text-base font-semibold leading-none">ShopPilot CMS</p>
              <p className="mt-1 text-sm text-zinc-400">Store management workspace</p>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-center py-12">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-emerald-400">Admin dashboard</p>
            <h1 className="mt-4 max-w-md text-5xl font-semibold leading-[1.05] text-white">
              Control your store from one clean workspace.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-zinc-300">
              Sign in to manage products, customers, payments, content, and daily operations.
            </p>
          </div>

          <div className="grid gap-3">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950/70 p-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-semibold text-white">Backend connection</p>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  Ready
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-zinc-400">Connected to the ShopPilot API environment.</p>
            </div>
          </div>
        </div>

        <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.08),transparent_34%),#0d031b] px-4 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-[460px] rounded-3xl border border-zinc-800 bg-zinc-950/45 p-5 shadow-2xl shadow-black/30 backdrop-blur sm:p-7 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none">
            <div className="mb-8 lg:hidden">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-zinc-950 text-base font-bold text-emerald-300 shadow-sm">
                SP
              </div>
              <p className="text-base font-semibold text-white">ShopPilot CMS</p>
              <p className="mt-1 text-sm leading-6 text-zinc-400">Store management workspace</p>
            </div>

            <div className="mb-8">
              <p className="hidden text-sm font-semibold uppercase tracking-[0.2em] text-emerald-400 lg:block">ShopPilot CMS</p>
              <h2 className="mt-2 text-[28px] font-semibold leading-tight text-white sm:text-3xl">Welcome back</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400">
                Enter your admin email and password to continue.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-zinc-300">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 text-[15px] text-white outline-none transition placeholder:text-zinc-600 hover:border-zinc-500 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                placeholder="admin@example.com"
                required
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="password" className="block text-sm font-semibold text-zinc-300">
                  Password
                </label>
              </div>
              <div className="flex h-12 rounded-2xl border border-zinc-700 bg-zinc-950 transition hover:border-zinc-500 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="min-w-0 flex-1 border-0 bg-transparent px-3.5 text-[15px] text-white outline-none placeholder:text-zinc-600"
                  placeholder="Enter password"
                  required
                />
                <button
                  type="button"
                  className="w-[72px] rounded-r-2xl border-l border-zinc-700 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900"
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error ? (
              <div className="rounded-2xl border border-red-500/40 bg-red-950/40 px-3.5 py-3 text-sm font-medium text-red-300" role="alert">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-12 w-full items-center justify-center rounded-2xl border border-emerald-500 bg-emerald-600 px-4 text-[15px] font-semibold text-white shadow-sm transition hover:bg-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:border-zinc-700 disabled:bg-zinc-800 disabled:text-zinc-500"
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>
            <p className="mt-4 text-center text-sm leading-6 text-zinc-400">Forgot your password? The person who set up your store can give you a new one.</p>
          </form>

            <p className="mt-6 text-center text-xs leading-5 text-zinc-500">
              Use the account provided by your store administrator.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

function LoginShellFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#07020f] px-5 text-zinc-100">
      <div className="w-full max-w-[430px] rounded-3xl border border-zinc-800 bg-[#0d031b] p-6 text-center shadow-[0_24px_90px_rgba(0,0,0,0.32)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-zinc-950 text-base font-bold text-emerald-300 shadow-sm">
          SP
        </div>
        <p className="mt-4 text-base font-semibold text-white">ShopPilot CMS</p>
        <p className="mt-2 text-sm text-zinc-400">Preparing secure admin sign in...</p>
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
