import { rowMoved, rowWay, t } from "@shoppilot/shared";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Product } from "../lib/storefront";
import { ProductCard } from "./ProductCard";

type ProductRowCarouselProps = {
  products: Product[];
  currency: string;
  mobileColumns?: "1" | "2";
  desktopColumns?: "3" | "4" | "5";
  carouselRows?: "1" | "2" | "3";
  productsPerRow?: "6" | "8" | "10" | "12";
  isEditorial: boolean;
  compact: boolean;
  showDescription: boolean;
  showQuickAdd: boolean;
  showWishlist: boolean;
  showStock: boolean;
};

function CarouselArrow({ direction, label, onClick, disabled }: { direction: "prev" | "next"; label: string; onClick: () => void; disabled: boolean }) {
  const sideClass = direction === "prev" ? "start-1 lg:-start-3" : "end-1 lg:-end-3";

  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`absolute ${sideClass} top-[38%] z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-brand-ink outline-none transition duration-200 hover:border-brand hover:bg-brand hover:text-on-brand focus-visible:ring-2 focus-visible:ring-slate-950 disabled:pointer-events-none disabled:opacity-0 sm:flex`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {direction === "prev" ? <path d="m15 18-6-6 6-6" /> : <path d="m9 6 6 6-6 6" />}
      </svg>
    </button>
  );
}

function Lane({ children, label }: { children: ReactNode; label: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startLeft: 0 });
  const [edge, setEdge] = useState({ start: true, end: false });

  const sync = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setEdge({ start: rowMoved(el) <= 2, end: rowMoved(el) >= el.scrollWidth - el.clientWidth - 2 });
  };

  useEffect(() => {
    sync();
    const el = scrollerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // One click moves exactly one card, so the row always lands cleanly on a card edge.
  const step = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: rowWay(el) * direction * (first.getBoundingClientRect().width + gap), behavior: "smooth" });
  };

  return (
    <div className="relative">
      <CarouselArrow direction="prev" label={t("Previous {label}", { label })} onClick={() => step(-1)} disabled={edge.start} />
      <CarouselArrow direction="next" label={t("Next {label}", { label })} onClick={() => step(1)} disabled={edge.end} />
      <div
        ref={scrollerRef}
        onScroll={sync}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") return;
          const el = scrollerRef.current;
          if (!el) return;
          drag.current = { active: true, moved: false, startX: event.clientX, startLeft: el.scrollLeft };
        }}
        onPointerMove={(event) => {
          const el = scrollerRef.current;
          if (!drag.current.active || !el) return;
          const delta = event.clientX - drag.current.startX;
          if (Math.abs(delta) > 4 && !drag.current.moved) {
            drag.current.moved = true;
            el.style.scrollSnapType = "none";
            el.style.cursor = "grabbing";
          }
          if (drag.current.moved) el.scrollLeft = drag.current.startLeft - delta;
        }}
        onPointerUp={() => {
          const el = scrollerRef.current;
          drag.current.active = false;
          if (el && drag.current.moved) {
            el.style.scrollSnapType = "";
            el.style.cursor = "";
          }
        }}
        onPointerLeave={() => {
          if (drag.current.active && drag.current.moved) {
            const el = scrollerRef.current;
            if (el) {
              el.style.scrollSnapType = "";
              el.style.cursor = "";
            }
          }
          drag.current.active = false;
        }}
        onClickCapture={(event) => {
          // A drag must not open the product it ended on.
          if (drag.current.moved) {
            event.preventDefault();
            event.stopPropagation();
            drag.current.moved = false;
          }
        }}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth sm:gap-4 lg:cursor-grab"
      >
        {children}
      </div>
    </div>
  );
}

export function ProductRowCarousel({
  products,
  currency,
  mobileColumns = "2",
  desktopColumns = "4",
  carouselRows = "2",
  productsPerRow = "10",
  isEditorial,
  compact,
  showDescription,
  showQuickAdd,
  showWishlist,
  showStock
}: ProductRowCarouselProps) {
  const laneCount = Math.max(1, Number(carouselRows) || 1);
  const laneSize = Math.max(1, Number(productsPerRow) || 10);
  const lanes = Array.from({ length: laneCount }, (_, index) => products.slice(index * laneSize, (index + 1) * laneSize)).filter((lane) => lane.length > 0);
  const mobileWidthClass = mobileColumns === "2" ? "basis-[calc((100%_-_0.75rem)/2)]" : "basis-[72%]";
  const desktopWidthClass =
    desktopColumns === "3"
      ? ""
      : desktopColumns === "5"
        ? "lg:basis-[calc((100%_-_4rem)/5)]"
        : "lg:basis-[calc((100%_-_3rem)/4)]";

  return (
    <div className="relative mt-6 sm:mt-9">
      <div className="space-y-6 sm:space-y-8">
        {lanes.map((lane, laneIndex) => (
          <Lane key={`lane-${laneIndex}`} label={t("products, row {number}", { number: laneIndex + 1 })}>
            {lane.map((product) => (
              <div key={product._id} className={`${mobileWidthClass} ${desktopWidthClass} shrink-0 snap-start sm:basis-[calc((100%_-_2rem)/3)]`}>
                <ProductCard
                  product={product}
                  currency={currency}
                  compact={compact}
                  showDescription={showDescription}
                  showCategory={!isEditorial}
                  showQuickAdd={showQuickAdd}
                  showWishlist={showWishlist}
                  showStock={showStock}
                />
              </div>
            ))}
          </Lane>
        ))}
      </div>
    </div>
  );
}
