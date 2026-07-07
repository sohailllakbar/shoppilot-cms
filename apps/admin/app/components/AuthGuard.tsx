"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { type AuthUser, clearAuth, getStoredUser, getToken, isAdminUser, setAuth } from "../lib/auth";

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
      <main suppressHydrationWarning className="flex min-h-screen items-center justify-center bg-[#07020f] px-6 text-zinc-100">
        <div suppressHydrationWarning className="w-full max-w-sm border border-zinc-800 bg-[#0d031b] px-6 py-5 text-center shadow-[0_24px_90px_rgba(0,0,0,0.32)]">
          <div className="mx-auto mb-4 h-10 w-10 animate-pulse border border-emerald-500/30 bg-zinc-950" />
          <p className="text-sm font-semibold text-white">Checking admin session...</p>
          <p className="mt-2 text-xs leading-5 text-zinc-500">Preparing your secure CMS workspace.</p>
        </div>
      </main>
    );
  }

  if (!user) return null;

  return children;
}
