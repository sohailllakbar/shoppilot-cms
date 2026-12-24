"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "../lib/api";
import {
  type AuthUser,
  clearAuth,
  getStoredUser,
  getToken,
  isAdminUser,
  setAuth,
} from "../lib/auth";

type MeResponse = {
  user: AuthUser;
};

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isUnreachable, setIsUnreachable] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Signing in again brings people back here, for example from the link in a new-order email.
    const signIn = () => {
      clearAuth();
      router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
    };

    const verifySession = async () => {
      const token = getToken();
      const storedUser = getStoredUser();

      if (!token || !isAdminUser(storedUser)) {
        signIn();
        return;
      }

      try {
        const response = await apiFetch<MeResponse>("/api/auth/me", { token });
        const verifiedUser = response.data?.user ?? null;
        if (!isAdminUser(verifiedUser)) {
          clearAuth();
          router.replace("/login");
          return;
        }

        setAuth(token, verifiedUser);
        setUser(verifiedUser);
        setIsUnreachable(false);
      } catch (cause) {
        // Only the API saying no ends the session. A dropped connection must not sign anyone out.
        if (cause instanceof ApiClientError && (cause.status === 401 || cause.status === 403)) signIn();
        else setIsUnreachable(true);
      } finally {
        setIsChecking(false);
      }
    };

    void verifySession();
  }, [pathname, router, attempt]);

  if (isChecking) {
    return (
      <main
        suppressHydrationWarning
        className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#07020f] px-4 py-10 text-zinc-100 sm:px-6"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(52,211,153,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(34,211,238,0.12),transparent_32%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/40 to-transparent" />

        <div
          suppressHydrationWarning
          className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d031b]/90 p-5 text-center shadow-[0_24px_90px_rgba(0,0,0,0.42)] ring-1 ring-white/5 backdrop-blur-xl sm:p-6"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-300 to-cyan-300 text-sm font-black text-zinc-950 shadow-lg shadow-emerald-950/30">
            SP
          </div>

          <div className="mx-auto mt-5 h-1.5 w-32 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-emerald-300" />
          </div>

          <p className="font-admin-heading mt-5 text-xl font-semibold tracking-tight text-white">
            Checking admin session
          </p>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-zinc-400">
            Preparing your secure ShopPilot CMS workspace.
          </p>

          <div className="mt-5 grid gap-2 rounded-3xl border border-white/10 bg-white/[0.03] p-3 text-left">
            {[
              "Verifying access token",
              "Loading admin permissions",
              "Opening protected workspace",
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-2 text-xs font-semibold text-zinc-400"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (!user && isUnreachable) {
    const retry = () => {
      setIsChecking(true);
      setAttempt((current) => current + 1);
    };

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#07020f] px-4 text-center text-zinc-100">
        <div role="alert" className="max-w-md">
          <h1 className="font-admin-heading text-2xl font-semibold text-white">We could not reach the server</h1>
          <p className="mt-3 text-base leading-7 text-zinc-400">You are still signed in. Check your internet connection, or try again in a moment.</p>
          <button type="button" onClick={retry} className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-emerald-400 px-6 text-sm font-bold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400/30">Try again</button>
        </div>
      </main>
    );
  }

  if (!user) return null;

  return children;
}
