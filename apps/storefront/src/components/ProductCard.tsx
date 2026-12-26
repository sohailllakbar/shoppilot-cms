import { responsiveImage, savingsText } from "@shoppilot/shared";
import { Link } from "react-router-dom";
import { useState, useSyncExternalStore } from "react";
import { addToBag } from "../lib/bag";
import { categoryName, formatMoney, productImage, type Product } from "../lib/storefront";
import { notifyCartUpdated } from "./CartActionLink";
import { notifyCartAdded } from "./miniCartEvents";
import { openQuickAdd } from "./quickAddEvents";
import { needsOptionChoice } from "../lib/productOptions";
import { WishlistHeartButton } from "./WishlistHeartButton";
import { cardPhoto, StorePhoto } from "./StorePhoto";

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
  /** On the screen as soon as the page opens, so its photo must not wait. */
  isFirst?: boolean;
};

const neverChanges = () => () => undefined;
/** A second photo is for a mouse resting on the card; a phone would only download it for nothing. */
const useCanHover = () => useSyncExternalStore(neverChanges, () => window.matchMedia("(hover: hover)").matches, () => false);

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
  compact = false,
  isFirst = false
}: ProductCardProps) {
  const [quickAddState, setQuickAddState] = useState<"idle" | "saving" | "added" | "error">("idle");
  const currentPrice = product.discountPrice ?? product.price;
  const hasDiscount = product.discountPrice !== null && product.discountPrice !== undefined;
  const savings = savingsText(product.price, product.discountPrice);
  const showFeaturedBadge = product.isFeatured && product.saleLabel?.toLowerCase() !== "featured";
  const mainImage = productImage(product);
  const [brokenHoverImage, setBrokenHoverImage] = useState("");
  const canHover = useCanHover();
  const hoverImage = (canHover && product.images?.find((image) => image && image !== mainImage && image !== brokenHoverImage)) || "";
  const swatches = (product.colors || []).slice(0, 5);
  const canQuickAdd = product.stock > 0;
  const isEditorial = presentation === "editorial";

  const quickAdd = async () => {
    if (!canQuickAdd) return;

    // Sizes and colours are chosen in the picker.
    if (needsOptionChoice(product)) {
      openQuickAdd(product);
      return;
    }

    setQuickAddState("saving");
    try {
      await addToBag({ product: product._id, quantity: 1 }, { name: product.name, price: currentPrice });
      setQuickAddState("added");
      notifyCartUpdated();
      notifyCartAdded();
      window.setTimeout(() => setQuickAddState("idle"), 1800);
    } catch {
      setQuickAddState("error");
      window.setTimeout(() => setQuickAddState("idle"), 1800);
    }
  };

  const quickAddLabel =
    quickAddState === "saving" ? "Adding..." : quickAddState === "added" ? "Added" : quickAddState === "error" ? "Try again" : canQuickAdd ? "Quick add" : "Sold out";

  return (
    <article className={`group bg-white transition duration-300 ${isEditorial ? "overflow-visible" : "overflow-hidden rounded-[1.6rem] border border-white shadow-[0_16px_45px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70 hover:-translate-y-1 hover:shadow-[0_26px_70px_rgba(15,23,42,0.12)]"}`}>
      <div className={`relative overflow-hidden bg-slate-100 ${isEditorial ? "aspect-[3/4] rounded-sm" : "aspect-[4/5]"}`}>
        <Link to={`/products/${product.slug}`} className="block h-full w-full" aria-label={`View ${product.name}`}>
          <StorePhoto src={mainImage} {...cardPhoto} alt={product.name} loading={isFirst ? "eager" : "lazy"} fetchPriority={isFirst ? "high" : "auto"} decoding="async" className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.035] ${hoverImage ? "group-hover:opacity-0" : ""}`} />
          {hoverImage ? (
            <img {...responsiveImage(hoverImage, cardPhoto.widths, cardPhoto.defaultWidth)} sizes={cardPhoto.sizes} alt={`${product.name} alternate view`} loading="lazy" decoding="async" onError={() => setBrokenHoverImage(hoverImage)} className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:scale-[1.035] group-hover:opacity-100" />
          ) : null}
        </Link>
        <div className={`absolute left-3 top-3 flex flex-col gap-2 ${isEditorial ? "!left-2 !top-2 sm:!left-3 sm:!top-3" : ""}`}>
          {product.saleLabel ? <span className={`w-fit bg-accent text-on-accent ${isEditorial ? "px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em]" : "rounded-full px-2.5 py-1 text-xs font-bold"}`}>{product.saleLabel}</span> : null}
          {savings && showPrice ? <span className={`w-fit bg-white text-red-700 ${isEditorial ? "px-2 py-1 text-[11px] font-bold" : "rounded-full px-2.5 py-1 text-xs font-bold shadow-sm"}`}>{savings}</span> : null}
          {showFeaturedBadge && !isEditorial ? <span className="w-fit rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-950 shadow-sm backdrop-blur">Featured</span> : null}
        </div>
        {showWishlist ? <WishlistHeartButton productId={product._id} /> : null}
        {showQuickAdd ? (
          <button
            type="button"
            disabled={!canQuickAdd || quickAddState === "saving"}
            aria-label={`${quickAddLabel}: ${product.name}`}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void quickAdd();
            }}
            className={`absolute z-10 h-10 text-xs font-bold sm:h-11 sm:text-sm shadow-lg transition [@media(hover:hover)_and_(min-width:640px)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 disabled:cursor-not-allowed ${isEditorial ? "inset-x-2 bottom-2 rounded-sm uppercase tracking-[0.14em] sm:inset-x-3 sm:bottom-3" : "inset-x-2 bottom-2 rounded-xl sm:inset-x-3 sm:bottom-3 sm:rounded-2xl"} ${
              quickAddState === "added"
                ? "bg-emerald-600 text-white"
                : quickAddState === "error"
                  ? "bg-amber-500 text-white"
                  : canQuickAdd
                    ? "bg-white text-brand-ink hover:bg-brand hover:text-on-brand"
                    : "bg-slate-200 text-slate-500"
            }`}
          >
            {quickAddLabel}
          </button>
        ) : null}
        {!isEditorial ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/20 to-transparent opacity-0 transition group-hover:opacity-100" /> : null}
      </div>
      <Link to={`/products/${product.slug}`} className={`block ${isEditorial ? "pt-3" : "p-3 sm:p-5"}`}>
        {showCategory && !isEditorial ? <p className="truncate text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">{categoryName(product.category)}</p> : null}
        <h3 className={`${isEditorial ? "line-clamp-2 text-sm font-medium leading-5 tracking-normal text-slate-950 sm:text-[15px]" : `${compact ? "text-sm sm:text-base" : "text-base sm:text-lg"} mt-1 line-clamp-2 font-semibold leading-snug text-slate-950`}`}>{product.name}</h3>
        {showDescription ? <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">{product.shortDescription || `Explore ${product.name}.`}</p> : null}
        {showSwatches && swatches.length ? (
          <div className="mt-3 flex items-center gap-1.5" aria-label={`Available colors for ${product.name}`}>
            {swatches.map((color) => (
              <span key={color} title={color} className="h-4 w-4 rounded-full border border-white bg-slate-200 shadow-sm ring-1 ring-slate-200" style={{ backgroundColor: color.toLowerCase() }} />
            ))}
            {(product.colors?.length || 0) > swatches.length ? <span className="text-xs font-semibold text-slate-500">+{(product.colors?.length || 0) - swatches.length}</span> : null}
          </div>
        ) : null}
        <div className={`${isEditorial ? "mt-1.5" : "mt-2.5 flex flex-wrap items-end justify-between gap-x-3 gap-y-1 sm:mt-4"}`}>
          {showPrice ? (
            <div className={isEditorial ? "flex flex-wrap items-baseline gap-x-2" : ""}>
              <p className={`${isEditorial ? `text-sm font-semibold ${hasDiscount ? "text-red-700" : "text-slate-900"}` : "font-black text-slate-950"}`}>{formatMoney(currentPrice, currency)}</p>
              {hasDiscount ? <p className="text-xs text-slate-500 line-through">{formatMoney(product.price, currency)}</p> : null}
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
