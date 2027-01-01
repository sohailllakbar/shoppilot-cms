"use client";

import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { ApiClientError, apiFetch } from "../lib/api";
import {
  type AuthUser,
  clearAuth,
  getStoredUser,
  getToken,
  isAdminUser,
  setAuth,
} from "../lib/auth";
import { learnCountry } from "../lib/local";
import { refreshData } from "../lib/useData";

type MeResponse = {
  user: AuthUser;
};

/** Whom the API knew last. Every page has a guard of its own, and nobody should wait again on each of them. */
let lastChecked: { token: string; user: AuthUser } | null = null;
const knownUser = () => (lastChecked && lastChecked.token === getToken() ? lastChecked.user : null);

/**
 * Only people who may use the admin see a page. Somebody who was here before sees it at once, and the API is
 * asked in the meantime. That is safe: the API itself refuses every request of a person it does not know.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(knownUser);
  const [isUnreachable, setIsUnreachable] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Signing in again brings people back here, for example from the link in a new-order email.
    const signIn = () => {
      lastChecked = null;
      clearAuth();
      router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
    };

    const checkSession = async () => {
      const token = getToken();
      const storedUser = getStoredUser();
      if (!token || !isAdminUser(storedUser)) return signIn();
      setUser((current) => current ?? storedUser);

      try {
        const { data } = await apiFetch<MeResponse>("/api/auth/me", { token });
        const person = data?.user;
        if (!isAdminUser(person)) return signIn();
        lastChecked = { token, user: person };
        setAuth(token, person);
        setUser(person);
        setIsUnreachable(false);
        if (attempt) void refreshData("/api/");
      } catch (cause) {
        // Only the API saying no ends the session. A dropped connection must not sign anyone out.
        if (cause instanceof ApiClientError && (cause.status === 401 || cause.status === 403)) signIn();
        else setIsUnreachable(true);
      }
    };

    void checkSession();
  }, [pathname, router, attempt]);

  if (!user) {
    return (
      <main role="status" className="flex min-h-screen items-center justify-center bg-page">
        <span className="admin-late grid h-14 w-14 animate-pulse place-items-center rounded-2xl bg-emerald-500 text-sm font-black text-zinc-950">SP</span>
        <span className="sr-only">Loading…</span>
      </main>
    );
  }

  // Before anything of the page is drawn: its first words and days are in it already.
  learnCountry(user.storeCountry);

  return (
    <>
      {isUnreachable ? (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-red-600 px-4 py-2 text-center text-sm font-semibold leading-6 text-white lg:pl-[304px]">
          <span>We could not reach the server. You are still signed in. Check your internet connection.</span>
          <button type="button" onClick={() => setAttempt((current) => current + 1)} className="min-h-11 underline underline-offset-4">Try again</button>
        </div>
      ) : null}
      {/* Somebody whose level or country was changed meanwhile gets the page that belongs to the new one. */}
      <Fragment key={`${user.id} ${user.role} ${user.staffTier} ${user.storeCountry}`}>{children}</Fragment>
    </>
  );
}
