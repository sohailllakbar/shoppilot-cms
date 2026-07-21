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
  success: "border-emerald-400/30 bg-emerald-950/95 text-emerald-50 shadow-emerald-950/40",
  error: "border-rose-400/30 bg-rose-950/95 text-rose-50 shadow-rose-950/40",
  info: "border-cyan-400/25 bg-zinc-950/95 text-zinc-50 shadow-black/40",
};

const toneAccentStyles: Record<ToastTone, string> = {
  success: "bg-emerald-300 text-emerald-950",
  error: "bg-rose-300 text-rose-950",
  info: "bg-cyan-300 text-cyan-950",
};

const toneIcons: Record<ToastTone, string> = {
  success: "✓",
  error: "!",
  info: "i",
};

const toneLabels: Record<ToastTone, string> = {
  success: "Success",
  error: "Action needed",
  info: "Notice",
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
          <div
            key={toast.id}
            className={`pointer-events-auto overflow-hidden rounded-3xl border px-4 py-3 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl ${toneStyles[toast.tone]}`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-2xl text-sm font-black shadow-lg shadow-black/20 ${toneAccentStyles[toast.tone]}`}
                aria-hidden="true"
              >
                {toneIcons[toast.tone]}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-admin-mono text-[10px] font-black uppercase tracking-[0.2em] opacity-70">
                  {toneLabels[toast.tone]}
                </p>
                <p className="mt-1 text-sm font-semibold leading-5 text-current">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-2xl text-lg leading-none opacity-70 transition hover:bg-white/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                aria-label="Dismiss notification"
              >
                &times;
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
