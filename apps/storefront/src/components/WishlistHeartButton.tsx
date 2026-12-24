import { useState } from "react";
import { getCustomerToken, requestStorefrontApi } from "../lib/storefront";
import { notifyWishlistUpdated } from "./WishlistActionLink";

export function WishlistHeartButton({ productId }: { productId: string }) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const addToWishlist = async () => {
    const token = getCustomerToken();
    if (!token) {
      setState("error");
      window.setTimeout(() => setState("idle"), 1800);
      return;
    }

    setState("saving");
    try {
      await requestStorefrontApi("/api/wishlist", {
        method: "POST",
        body: JSON.stringify({ product: productId })
      }, token);
      setState("saved");
      notifyWishlistUpdated();
    } catch {
      setState("error");
      window.setTimeout(() => setState("idle"), 1800);
    }
  };

  const label = state === "saving" ? "Saving wishlist item" : state === "saved" ? "Saved to wishlist" : state === "error" ? "Sign in to save" : "Add to wishlist";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={state === "saving"}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void addToWishlist();
      }}
      className={`absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white/95 text-slate-950 shadow-[0_14px_35px_rgba(15,23,42,0.14)] backdrop-blur transition hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10 active:scale-95 disabled:cursor-wait sm:h-10 sm:w-10 group-hover:opacity-100 focus-visible:opacity-100 ${
        state === "saved" ? "border-red-100 bg-red-50 text-red-600" : ""
      } ${state === "error" ? "border-amber-100 bg-amber-50 text-amber-700" : ""} ${state === "saved" || state === "error" ? "" : "[@media(hover:hover)_and_(min-width:640px)]:opacity-0"}`}
    >
      {state === "saving" ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 sm:h-4 sm:w-4" fill={state === "saved" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
        </svg>
      )}
      <span className="sr-only">{label}</span>
    </button>
  );
}
