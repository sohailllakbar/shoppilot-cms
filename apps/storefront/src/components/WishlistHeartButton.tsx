import { t } from "@shoppilot/shared";
import { useEffect, useState } from "react";
import { saveProduct, useIsSaved } from "../lib/wishlist";

/** Saves a product with one tap, with or without an account. */
export function WishlistHeartButton({ productId, name, onTap }: { productId: string; name: string; /** Instead of saving here: the wishlist page offers a way back. */ onTap?: () => void }) {
  const isSaved = useIsSaved(productId);
  const [hasFailed, setHasFailed] = useState(false);
  const [wasTapped, setWasTapped] = useState(false);

  useEffect(() => {
    if (!hasFailed) return;
    const timer = window.setTimeout(() => setHasFailed(false), 3000);
    return () => window.clearTimeout(timer);
  }, [hasFailed]);

  return (
    <div className="absolute end-1 top-1 z-10 flex flex-row-reverse items-center gap-1 sm:end-2 sm:top-2">
      <button
        type="button"
        aria-pressed={isSaved}
        aria-label={t("Save {name} to your wishlist", { name })}
        title={isSaved ? t("Saved") : t("Save")}
        onClick={() => {
          if (onTap) {
            onTap();
            return;
          }
          setHasFailed(false);
          setWasTapped(true);
          saveProduct(productId, !isSaved).catch(() => setHasFailed(true));
        }}
        className="group/heart grid h-11 w-11 place-items-center focus-visible:outline-none"
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-950 transition-colors group-hover/heart:bg-white group-focus-visible/heart:ring-2 group-focus-visible/heart:ring-slate-950">
          <svg key={String(isSaved)} aria-hidden="true" viewBox="0 0 24 24" className={`h-[18px] w-[18px] ${isSaved ? "text-red-600" : ""} ${isSaved && wasTapped ? "heart-pop" : ""}`} fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
          </svg>
        </span>
      </button>
      <span role="status" className={hasFailed ? "rounded-control bg-white px-2 py-1 text-xs font-medium text-red-700" : "sr-only"}>{hasFailed ? t("Not saved. Try again.") : ""}</span>
    </div>
  );
}
