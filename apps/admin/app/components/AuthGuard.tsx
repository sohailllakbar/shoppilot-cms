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
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6">
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-sm">
          Checking admin session...
        </div>
      </main>
    );
  }

  if (!user) return null;

  return children;
}
