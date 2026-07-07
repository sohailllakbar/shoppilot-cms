"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiBaseUrl, customerTokenKey } from "../lib/storefront";

type CartResponse = {
  cart?: {
    totalItems?: number;
  };
};

const cartUpdatedEvent = "shoppilot-cart-updated";

export const notifyCartUpdated = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(cartUpdatedEvent));
  }
};

export function useCartCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const loadCount = async () => {
      const token = window.localStorage.getItem(customerTokenKey) ?? "";
      if (!token) {
        setCount(0);
        return;
      }

      try {
        const response = await fetch(`${apiBaseUrl}/api/cart`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        const payload = (await response.json()) as { success?: boolean; data?: CartResponse };
        setCount(payload.success ? payload.data?.cart?.totalItems ?? 0 : 0);
      } catch {
        setCount(0);
      }
    };

    void loadCount();
    window.addEventListener(cartUpdatedEvent, loadCount);
    window.addEventListener("focus", loadCount);

    return () => {
      window.removeEventListener(cartUpdatedEvent, loadCount);
      window.removeEventListener("focus", loadCount);
    };
  }, []);

  return count;
}

export function CartActionLink({ label = "Basket", className = "inline-flex" }: { label?: string; className?: string }) {
  const count = useCartCount();

  return (
    <Link href="/cart" aria-label={`${label}, ${count} item${count === 1 ? "" : "s"}`} title={label} className={`relative h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 sm:h-10 sm:w-10 ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 8h12l-1 12H7L6 8Z" />
        <path d="M9 8a3 3 0 0 1 6 0" />
      </svg>
      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-950 px-1 text-[10px] font-bold text-white">{count}</span>
      <span className="sr-only">{label}</span>
    </Link>
  );
}
