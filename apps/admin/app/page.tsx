"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getStoredUser, getToken, isAdminUser } from "./lib/auth";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    router.replace(token && isAdminUser(user) ? "/dashboard" : "/login");
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6">
      <div className="rounded-lg border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-sm">
        Opening ShopPilot Admin...
      </div>
    </main>
  );
}
