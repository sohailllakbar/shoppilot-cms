"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiFetch } from "../lib/api";
import { type AuthUser, clearAuth, getStoredUser, getToken, isAdminUser, setAuth } from "../lib/auth";

type LoginResponse = {
  token: string;
  user: AuthUser;
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (token && isAdminUser(user)) router.replace("/dashboard");
  }, [router]);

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
      router.replace("/dashboard");
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Login failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#edf2f7] text-slate-950">
      <section className="mx-auto grid min-h-screen w-full max-w-[1440px] bg-white lg:grid-cols-[minmax(420px,0.92fr)_minmax(520px,1.08fr)]">
        <div className="hidden min-h-screen border-r border-slate-200 bg-slate-950 px-10 py-9 text-white lg:flex lg:flex-col">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white text-base font-bold text-slate-950 shadow-sm">
              SP
            </div>
            <div>
              <p className="text-base font-semibold leading-none">ShopPilot CMS</p>
              <p className="mt-1 text-sm text-slate-400">Store management workspace</p>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-center py-12">
            <p className="text-sm font-semibold uppercase text-slate-400">Admin dashboard</p>
            <h1 className="mt-4 max-w-md text-5xl font-semibold leading-[1.05] text-white">
              Control your store from one clean workspace.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-300">
              Sign in to manage products, customers, payments, content, and daily operations.
            </p>
          </div>

          <div className="grid gap-3">
            <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-semibold text-white">Backend connection</p>
                <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  Ready
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-400">Connected to the ShopPilot API environment.</p>
            </div>
          </div>
        </div>

        <div className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-[430px]">
            <div className="mb-8 lg:hidden">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-950 text-base font-bold text-white shadow-sm">
                SP
              </div>
              <p className="text-base font-semibold text-slate-950">ShopPilot CMS</p>
              <p className="mt-1 text-sm leading-6 text-slate-500">Store management workspace</p>
            </div>

            <div className="mb-8">
              <p className="hidden text-sm font-semibold uppercase text-slate-500 lg:block">ShopPilot CMS</p>
              <h2 className="mt-2 text-[28px] font-semibold leading-tight text-slate-950 sm:text-3xl">Welcome back</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Enter your admin email and password to continue.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-800">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-[15px] text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
                placeholder="admin@example.com"
                required
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="password" className="block text-sm font-semibold text-slate-800">
                  Password
                </label>
              </div>
              <div className="flex h-12 rounded-lg border border-slate-300 bg-white transition hover:border-slate-400 focus-within:border-slate-950 focus-within:ring-4 focus-within:ring-slate-950/10">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="min-w-0 flex-1 rounded-l-lg border-0 bg-transparent px-3.5 text-[15px] text-slate-950 outline-none placeholder:text-slate-400"
                  placeholder="Enter password"
                  required
                />
                <button
                  type="button"
                  className="w-[72px] border-l border-slate-300 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700" role="alert">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-12 w-full items-center justify-center rounded-lg bg-slate-950 px-4 text-[15px] font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-950/20 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

            <p className="mt-6 text-center text-xs leading-5 text-slate-500">
              Use the account provided by your store administrator.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
