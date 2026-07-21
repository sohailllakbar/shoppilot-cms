"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiBaseUrl, customerTokenKey } from "../lib/storefront";

type WishlistResponse = {
  total?: number;
};

const wishlistUpdatedEvent = "shoppilot-wishlist-updated";
const wishlistCountTimeoutMs = 2500;

export const notifyWishlistUpdated = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(wishlistUpdatedEvent));
  }
};

export function useWishlistCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const loadCount = async () => {
      const token = window.localStorage.getItem(customerTokenKey) ?? "";
      if (!token) {
        setCount(0);
        return;
      }

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), wishlistCountTimeoutMs);

      try {
        const response = await fetch(`${apiBaseUrl}/api/wishlist`, {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        const payload = (await response.json()) as { success?: boolean; data?: WishlistResponse };
        setCount(payload.success ? payload.data?.total ?? 0 : 0);
      } catch {
        setCount(0);
      } finally {
        window.clearTimeout(timeout);
      }
    };

    void loadCount();
    window.addEventListener(wishlistUpdatedEvent, loadCount);
    window.addEventListener("focus", loadCount);

    return () => {
      window.removeEventListener(wishlistUpdatedEvent, loadCount);
      window.removeEventListener("focus", loadCount);
    };
  }, []);

  return count;
}

export function WishlistActionLink({ className = "inline-flex" }: { className?: string }) {
  const count = useWishlistCount();

  return (
    <Link href="/wishlist" aria-label={`Wishlist, ${count} item${count === 1 ? "" : "s"}`} title="Wishlist" className={`group relative h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10 sm:h-10 sm:w-10 ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 transition group-hover:scale-105" fill={count > 0 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
      </svg>
      {count > 0 ? <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-950 px-1 text-[10px] font-black text-white shadow-sm ring-2 ring-white">{count}</span> : null}
      <span className="sr-only">Wishlist</span>
    </Link>
  );
}
