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

/** Whom the API knew last. Every page has a guard of its own, and nobody should wait again on each of them. */
let lastChecked: { token: string; user: AuthUser } | null = null;
const knownUser = () => (lastChecked && lastChecked.token === getToken() ? lastChecked.user : null);

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(knownUser);
  const [isChecking, setIsChecking] = useState(() => !knownUser());
  const [isUnreachable, setIsUnreachable] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Signing in again brings people back here, for example from the link in a new-order email.
    const signIn = () => {
      lastChecked = null;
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

        lastChecked = { token, user: verifiedUser };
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
      <main role="status" className="flex min-h-screen items-center justify-center bg-zinc-950">
        <span className="admin-late grid h-14 w-14 animate-pulse place-items-center rounded-2xl bg-emerald-500 text-sm font-black text-zinc-950">SP</span>
        <span className="sr-only">Loading…</span>
      </main>
    );
  }

  if (!user && isUnreachable) {
    const retry = () => {
      setIsChecking(true);
      setAttempt((current) => current + 1);
    };

    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-center text-zinc-100">
        <div role="alert" className="max-w-md">
          <h1 className="font-admin-heading text-2xl font-semibold text-white">We could not reach the server</h1>
          <p className="mt-3 text-base leading-7 text-zinc-400">You are still signed in. Check your internet connection, or try again in a moment.</p>
          <button type="button" onClick={retry} className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400/30">Try again</button>
        </div>
      </main>
    );
  }

  if (!user) return null;

  return children;
}
