"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

type ToastTone = "success" | "error" | "info";

type Toast = {
  id: number;
  message: string;
  tone: ToastTone;
};

type AdminToastContextValue = {
  showToast: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
};

const AdminToastContext = createContext<AdminToastContextValue | null>(null);

const tones: Record<ToastTone, { frame: string; mark: string; sign: string }> = {
  success: { frame: "border-emerald-500/40", mark: "bg-emerald-500 text-zinc-950", sign: "✓" },
  error: { frame: "border-red-500/50", mark: "bg-red-600 text-white", sign: "!" },
  info: { frame: "border-zinc-700", mark: "bg-zinc-700 text-strong", sign: "i" }
};

export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message: string, tone: ToastTone = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
  }, []);

  useEffect(() => {
    if (!toasts.length) return;
    const timers = toasts.map((toast) =>
      window.setTimeout(() => dismiss(toast.id), toast.tone === "error" ? 6500 : 4200),
    );
    return () => {
      timers.forEach(window.clearTimeout);
    };
  }, [dismiss, toasts]);

  const value = useMemo<AdminToastContextValue>(
    () => ({
      showToast,
      success: (message) => showToast(message, "success"),
      error: (message) => showToast(message, "error"),
      info: (message) => showToast(message, "info"),
    }),
    [showToast],
  );

  return (
    <AdminToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-3 top-3 z-[80] flex flex-col gap-3 sm:inset-x-auto sm:right-6 sm:top-6 sm:w-full sm:max-w-sm"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((toast) => (
          <div key={toast.id} role={toast.tone === "error" ? "alert" : undefined} className={`pointer-events-auto flex items-center gap-3 rounded-2xl border bg-zinc-900 py-2 pl-4 pr-2 shadow-xl shadow-black/20 ${tones[toast.tone].frame}`}>
            <span aria-hidden="true" className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${tones[toast.tone].mark}`}>{tones[toast.tone].sign}</span>
            <p className="min-w-0 flex-1 break-words py-1 text-sm font-semibold leading-6 text-strong">{toast.message}</p>
            <button type="button" aria-label="Close this message" onClick={() => dismiss(toast.id)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl leading-none text-zinc-400 transition hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">&times;</button>
          </div>
        ))}
      </div>
    </AdminToastContext.Provider>
  );
}

export function useAdminToast() {
  const context = useContext(AdminToastContext);
  if (!context) {
    throw new Error("useAdminToast must be used inside AdminToastProvider");
  }
  return context;
}
