"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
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

  useEffect(() => {
    const verifySession = async () => {
      const token = getToken();
      const storedUser = getStoredUser();

      if (!token || !isAdminUser(storedUser)) {
        clearAuth();
        router.replace(`/login?next=${encodeURIComponent(pathname)}`);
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
      } catch {
        clearAuth();
        router.replace("/login");
        return;
      } finally {
        setIsChecking(false);
      }
    };

    void verifySession();
  }, [pathname, router]);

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

  if (!user) return null;

  return children;
}
