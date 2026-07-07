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

const toneStyles: Record<ToastTone, string> = {
  success: "border-emerald-500/40 bg-emerald-950/95 text-emerald-100 shadow-emerald-950/30",
  error: "border-red-500/40 bg-red-950/95 text-red-100 shadow-red-950/30",
  info: "border-zinc-600 bg-zinc-950/95 text-zinc-100 shadow-black/30"
};

const toneLabels: Record<ToastTone, string> = {
  success: "Success",
  error: "Action needed",
  info: "Notice"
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
    const timers = toasts.map((toast) => window.setTimeout(() => dismiss(toast.id), toast.tone === "error" ? 6500 : 4200));
    return () => {
      timers.forEach(window.clearTimeout);
    };
  }, [dismiss, toasts]);

  const value = useMemo<AdminToastContextValue>(
    () => ({
      showToast,
      success: (message) => showToast(message, "success"),
      error: (message) => showToast(message, "error"),
      info: (message) => showToast(message, "info")
    }),
    [showToast]
  );

  return (
    <AdminToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[80] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3 sm:right-6 sm:top-6" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div key={toast.id} className={`pointer-events-auto border px-4 py-3 shadow-2xl backdrop-blur ${toneStyles[toast.tone]}`}>
            <div className="flex items-start gap-3">
              <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-current" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black uppercase tracking-[0.18em] opacity-70">{toneLabels[toast.tone]}</p>
                <p className="mt-1 text-sm font-semibold leading-5">{toast.message}</p>
              </div>
              <button type="button" onClick={() => dismiss(toast.id)} className="shrink-0 px-2 text-lg leading-none opacity-70 transition hover:opacity-100" aria-label="Dismiss notification">
                ×
              </button>
            </div>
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
