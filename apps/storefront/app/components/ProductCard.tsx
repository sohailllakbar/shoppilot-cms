"use client";

import Link from "next/link";
import { useState } from "react";
import { categoryName, fallbackImage, formatMoney, getCustomerToken, requestStorefrontApi, type Product } from "../lib/storefront";
import { notifyCartUpdated } from "./CartActionLink";
import { WishlistHeartButton } from "./WishlistHeartButton";

type ProductCardProps = {
  product: Product;
  currency?: string;
  presentation?: "catalog" | "editorial";
  showDescription?: boolean;
  showStock?: boolean;
  showQuickAdd?: boolean;
  showWishlist?: boolean;
  showCategory?: boolean;
  showSwatches?: boolean;
  showPrice?: boolean;
  compact?: boolean;
};

const productImage = (product: Product) => product.images?.[0] || fallbackImage;

export function ProductCard({
  product,
  currency = "PKR",
  presentation = "catalog",
  showDescription = true,
  showStock = true,
  showQuickAdd = true,
  showWishlist = true,
  showCategory = true,
  showSwatches = true,
  showPrice = true,
  compact = false
}: ProductCardProps) {
  const [quickAddState, setQuickAddState] = useState<"idle" | "saving" | "added" | "auth" | "error">("idle");
  const currentPrice = product.discountPrice ?? product.price;
  const hasDiscount = product.discountPrice !== null && product.discountPrice !== undefined;
  const showFeaturedBadge = product.isFeatured && product.saleLabel?.toLowerCase() !== "featured";
  const mainImage = productImage(product);
  const hoverImage = product.images?.find((image) => image && image !== mainImage) || "";
  const swatches = (product.colors || []).slice(0, 5);
  const canQuickAdd = product.stock > 0;
  const isEditorial = presentation === "editorial";

  const quickAdd = async () => {
    const token = getCustomerToken();
    if (!token) {
      setQuickAddState("auth");
      window.setTimeout(() => setQuickAddState("idle"), 1800);
      return;
    }

    if (!canQuickAdd) return;

    setQuickAddState("saving");
    try {
      await requestStorefrontApi("/api/cart", {
        method: "POST",
        body: JSON.stringify({ product: product._id, quantity: 1 })
      }, token);
      setQuickAddState("added");
      notifyCartUpdated();
      window.setTimeout(() => setQuickAddState("idle"), 1800);
    } catch {
      setQuickAddState("error");
      window.setTimeout(() => setQuickAddState("idle"), 1800);
    }
  };

  const quickAddLabel =
    quickAddState === "saving" ? "Adding..." : quickAddState === "added" ? "Added" : quickAddState === "auth" ? "Sign in first" : quickAddState === "error" ? "Try again" : canQuickAdd ? "Quick add" : "Sold out";

  return (
    <article className={`group bg-white transition duration-300 ${isEditorial ? "overflow-visible" : "overflow-hidden rounded-[1.6rem] border border-white shadow-[0_16px_45px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70 hover:-translate-y-1 hover:shadow-[0_26px_70px_rgba(15,23,42,0.12)]"}`}>
      <div className={`relative overflow-hidden bg-slate-100 ${isEditorial ? "aspect-[3/4] rounded-sm" : "aspect-[4/5]"}`}>
        <Link href={`/products/${product.slug}`} className="block h-full w-full" aria-label={`View ${product.name}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mainImage} alt={product.name} className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.035] ${hoverImage ? "group-hover:opacity-0" : ""}`} />
          {hoverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hoverImage} alt={`${product.name} alternate view`} className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:scale-[1.035] group-hover:opacity-100" />
          ) : null}
        </Link>
        <div className={`absolute left-3 top-3 flex flex-col gap-2 ${isEditorial ? "left-4 top-4" : ""}`}>
          {product.saleLabel ? <span className={`w-fit bg-slate-950 text-white ${isEditorial ? "px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em]" : "rounded-full px-2.5 py-1 text-xs font-bold"}`}>{product.saleLabel}</span> : null}
          {showFeaturedBadge && !isEditorial ? <span className="w-fit rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-950 shadow-sm backdrop-blur">Featured</span> : null}
        </div>
        {showWishlist ? <WishlistHeartButton productId={product._id} /> : null}
        {showQuickAdd ? (
          <button
            type="button"
            disabled={!canQuickAdd || quickAddState === "saving"}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void quickAdd();
            }}
            className={`absolute z-10 h-11 text-sm font-bold opacity-100 shadow-lg transition sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 disabled:cursor-not-allowed ${isEditorial ? "inset-x-4 bottom-4 rounded-sm uppercase tracking-[0.16em]" : "inset-x-3 bottom-3 rounded-2xl"} ${
              quickAddState === "added"
                ? "bg-emerald-600 text-white"
                : quickAddState === "auth" || quickAddState === "error"
                  ? "bg-amber-500 text-white"
                  : canQuickAdd
                    ? "bg-white text-slate-950 hover:bg-slate-950 hover:text-white"
                    : "bg-slate-200 text-slate-500"
            }`}
          >
            {quickAddLabel}
          </button>
        ) : null}
        {!isEditorial ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/20 to-transparent opacity-0 transition group-hover:opacity-100" /> : null}
      </div>
      <Link href={`/products/${product.slug}`} className={`block ${isEditorial ? "pt-3" : "p-4 sm:p-5"}`}>
        {showCategory && !isEditorial ? <p className="truncate text-[11px] font-black uppercase tracking-[0.16em] text-slate-400">{categoryName(product.category)}</p> : null}
        <h3 className={`${isEditorial ? "line-clamp-2 text-sm font-medium leading-5 tracking-normal text-slate-950 sm:text-[15px]" : `${compact ? "text-base" : "text-lg"} mt-1.5 line-clamp-2 font-semibold leading-snug text-slate-950`}`}>{product.name}</h3>
        {showDescription ? <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">{product.shortDescription || `Explore ${product.name}.`}</p> : null}
        {showSwatches && swatches.length ? (
          <div className="mt-3 flex items-center gap-1.5" aria-label={`Available colors for ${product.name}`}>
            {swatches.map((color) => (
              <span key={color} title={color} className="h-4 w-4 rounded-full border border-white bg-slate-200 shadow-sm ring-1 ring-slate-200" style={{ backgroundColor: color.toLowerCase() }} />
            ))}
            {(product.colors?.length || 0) > swatches.length ? <span className="text-xs font-semibold text-slate-400">+{(product.colors?.length || 0) - swatches.length}</span> : null}
          </div>
        ) : null}
        <div className={`${isEditorial ? "mt-1.5" : "mt-4 flex items-end justify-between gap-3"}`}>
          {showPrice ? (
            <div>
              <p className={`${isEditorial ? "text-sm font-medium text-slate-700" : "font-black text-slate-950"}`}>{formatMoney(currentPrice, currency)}</p>
              {hasDiscount ? <p className="text-xs text-slate-400 line-through">{formatMoney(product.price, currency)}</p> : null}
            </div>
          ) : null}
          {showStock ? (
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${product.stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
              {product.stock > 0 ? `${product.stock} left` : "Sold out"}
            </span>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
