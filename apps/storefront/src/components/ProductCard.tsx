import { cardFact, responsiveImage, savingsText } from "@shoppilot/shared";
import { Link } from "react-router-dom";
import { useState, useSyncExternalStore } from "react";
import { addToBag } from "../lib/bag";
import { colourDots } from "../lib/colourDots";
import { useStoreType } from "../lib/storeKind";
import { categoryName, formatMoney, productImage, type Product } from "../lib/storefront";
import { notifyCartAdded, notifyCartUpdated } from "../lib/bagEvents";
import { openQuickAdd } from "./quickAddEvents";
import { needsOptionChoice } from "../lib/productOptions";
import { WishlistHeartButton } from "./WishlistHeartButton";
import { cardPhoto, StorePhoto } from "./StorePhoto";

type ProductCardProps = {
  product: Product;
  currency?: string;
  showDescription?: boolean;
  showStock?: boolean;
  showQuickAdd?: boolean;
  showWishlist?: boolean;
  /** Instead of saving or removing it here. */
  onHeart?: () => void;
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
  showDescription = false,
  showStock = false,
  showQuickAdd = true,
  showWishlist = true,
  onHeart,
  showCategory = false,
  showSwatches = true,
  showPrice = true,
  compact = false,
  isFirst = false
}: ProductCardProps) {
  const [quickAddState, setQuickAddState] = useState<"idle" | "saving" | "added" | "error">("idle");
  const currentPrice = product.discountPrice ?? product.price;
  const hasDiscount = product.discountPrice !== null && product.discountPrice !== undefined;
  const fact = cardFact(useStoreType(), product.attributes);
  const savings = savingsText(product.price, product.discountPrice);
  const [chosenColour, setChosenColour] = useState("");
  const { dots, more } = showSwatches ? colourDots(product) : { dots: [], more: 0 };
  const mainImage = dots.find((dot) => dot.label === chosenColour)?.photo || productImage(product);
  const [brokenHoverImage, setBrokenHoverImage] = useState("");
  const canHover = useCanHover();
  // A shopper who picked a colour wants to look at that colour.
  const hoverImage = (canHover && !chosenColour && product.images?.find((image) => image && image !== mainImage && image !== brokenHoverImage)) || "";
  const canQuickAdd = product.stock > 0;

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
    <article className="group relative">
      <div className="relative aspect-[var(--card-ratio)] overflow-hidden rounded-photo bg-photo-ground">
        <Link to={`/products/${product.slug}`} className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-950" aria-label={`View ${product.name}`} tabIndex={-1}>
          <StorePhoto src={mainImage} {...cardPhoto} alt={product.name} loading={isFirst ? "eager" : "lazy"} fetchPriority={isFirst ? "high" : "auto"} decoding="async" className={`h-full w-full object-cover transition duration-700 ease-out motion-reduce:transition-none motion-safe:group-hover:scale-[1.03] ${hoverImage ? "group-hover:opacity-0" : ""}`} />
          {hoverImage ? (
            <img {...responsiveImage(hoverImage, cardPhoto.widths, cardPhoto.defaultWidth)} sizes={cardPhoto.sizes} alt="" loading="lazy" decoding="async" onError={() => setBrokenHoverImage(hoverImage)} className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 ease-out group-hover:opacity-100 motion-reduce:transition-none motion-safe:group-hover:scale-[1.03]" />
          ) : null}
        </Link>
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1 text-[11px] font-semibold leading-4 sm:left-3 sm:top-3">
          {product.stock <= 0 ? <span className="rounded-control bg-white px-2 py-1 text-slate-700">Sold out</span> : null}
          {product.saleLabel ? <span className="rounded-control bg-accent px-2 py-1 text-on-accent">{product.saleLabel}</span> : null}
          {savings && showPrice ? <span className="rounded-control bg-white px-2 py-1 text-red-700">{savings}</span> : null}
        </div>
        {showWishlist ? <WishlistHeartButton productId={product._id} name={product.name} onTap={onHeart} /> : null}
        {showQuickAdd && canQuickAdd ? (
          <button
            type="button"
            disabled={quickAddState === "saving"}
            aria-label={`${quickAddLabel}: ${product.name}`}
            onClick={() => void quickAdd()}
            className={`absolute bottom-2 right-2 z-10 grid h-11 w-11 place-items-center rounded-full transition duration-200 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 group-hover:opacity-100 disabled:cursor-wait sm:[@media(hover:hover)]:inset-x-3 sm:[@media(hover:hover)]:bottom-3 sm:[@media(hover:hover)]:w-auto sm:[@media(hover:hover)]:rounded-control sm:[@media(hover:hover)]:opacity-0 ${
              quickAddState === "added" ? "bg-emerald-700 text-white" : quickAddState === "error" ? "bg-amber-100 text-amber-900" : "bg-white text-brand-ink hover:bg-brand hover:text-on-brand"
            }`}
          >
            {/* A finger gets a small round button that hides little of the photo; a mouse gets the words. */}
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 sm:[@media(hover:hover)]:hidden" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d={quickAddState === "added" ? "m5 13 4 4L19 7" : quickAddState === "error" ? "M12 7v6M12 17h.01" : "M12 5v14M5 12h14"} />
            </svg>
            <span aria-hidden="true" className="hidden text-[13px] font-semibold sm:[@media(hover:hover)]:block">{quickAddLabel}</span>
          </button>
        ) : null}
      </div>
      <div className="pt-3 [text-align:var(--card-align)]">
        {showCategory && categoryName(product.category) ? <p className="mb-0.5 truncate text-xs text-slate-600">{categoryName(product.category)}</p> : null}
        <h3 className={`line-clamp-2 leading-5 text-slate-950 ${compact ? "text-[13px]" : "text-sm sm:text-[15px]"}`}>
          <Link to={`/products/${product.slug}`} className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">{product.name}</Link>
        </h3>
        {fact ? <p className="mt-0.5 truncate text-[13px] leading-5 text-slate-600">{fact}</p> : null}
        {showDescription && product.shortDescription ? <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-slate-600">{product.shortDescription}</p> : null}
        {showPrice ? (
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm [justify-content:var(--card-align)]">
            <span className={`font-semibold ${hasDiscount ? "text-red-700" : "text-slate-950"}`}>{formatMoney(currentPrice, currency)}</span>
            {hasDiscount ? <s className="text-[13px] text-slate-500"><span className="sr-only">Old price: </span>{formatMoney(product.price, currency)}</s> : null}
          </p>
        ) : null}
        {showStock && product.stock > 0 ? <p className="mt-1 text-[13px] text-slate-600">{product.stock} left</p> : null}
        {dots.length ? (
          <div role="group" aria-label={`Colours of ${product.name}`} className="-mx-1.5 mt-1 flex items-center [justify-content:var(--card-align)]">
            {dots.map((dot) =>
              dot.photo ? (
                <button
                  key={dot.label}
                  type="button"
                  aria-label={`Show it in ${dot.label}`}
                  title={dot.label}
                  aria-pressed={chosenColour === dot.label}
                  onClick={() => setChosenColour(dot.label)}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setChosenColour(dot.label)}
                  className="group/dot grid h-8 w-7 place-items-center focus-visible:outline-none"
                >
                  <span className={`block h-4 w-4 rounded-full border border-black/15 ring-offset-2 transition-shadow group-focus-visible/dot:ring-2 group-focus-visible/dot:ring-slate-950 ${chosenColour === dot.label ? "ring-1 ring-slate-950" : ""}`} style={{ backgroundColor: dot.hex }} />
                </button>
              ) : (
                <span key={dot.label} title={dot.label} className="grid h-8 w-7 place-items-center">
                  <span className="block h-4 w-4 rounded-full border border-black/15" style={{ backgroundColor: dot.hex }} />
                  <span className="sr-only">{dot.label}</span>
                </span>
              )
            )}
            {more > 0 ? <span className="ml-1 text-xs text-slate-600">+{more}</span> : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
