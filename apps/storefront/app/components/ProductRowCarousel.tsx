"use client";

import { useEffect, useRef, useState } from "react";
import type { Product } from "../lib/storefront";
import { ProductCard } from "./ProductCard";

type ProductRowCarouselProps = {
  products: Product[];
  currency: string;
  animationSpeed?: "slow" | "normal" | "fast";
  carouselDirection?: "left" | "right";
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

const intervalBySpeed = {
  slow: 5200,
  normal: 3600,
  fast: 2200
};

function CarouselArrow({ direction, label, onClick }: { direction: "prev" | "next"; label: string; onClick: () => void }) {
  const sideClass = direction === "prev" ? "left-1 sm:left-2 lg:left-4" : "right-1 sm:right-2 lg:right-4";

  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`absolute ${sideClass} top-[42%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-white/92 text-slate-950 shadow-[0_18px_50px_rgba(15,23,42,0.18)] outline-none backdrop-blur-md transition duration-300 hover:scale-105 hover:border-slate-950 hover:bg-slate-950 hover:text-white focus:ring-4 focus:ring-slate-950/15 active:scale-95 sm:h-11 sm:w-11 lg:h-12 lg:w-12 lg:opacity-90 lg:group-hover/lane:opacity-100`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round">
        {direction === "prev" ? <path d="m15 18-6-6 6-6" /> : <path d="m9 6 6 6-6 6" />}
      </svg>
    </button>
  );
}

export function ProductRowCarousel({
  products,
  currency,
  animationSpeed = "normal",
  carouselDirection = "left",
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
  const scrollerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [isPaused, setIsPaused] = useState(false);
  const laneCount = Math.max(1, Number(carouselRows) || 1);
  const laneSize = Math.max(1, Number(productsPerRow) || 10);
  const lanes = Array.from({ length: laneCount }, (_, index) => products.slice(index * laneSize, (index + 1) * laneSize)).filter((lane) => lane.length > 0);
  const mobileWidthClass = mobileColumns === "2" ? "basis-[calc((100%_-_0.75rem)/2)]" : "basis-[72%]";
  const desktopWidthClass =
    desktopColumns === "3"
      ? "lg:basis-[calc((100%_-_2rem)/3)]"
      : desktopColumns === "5"
        ? "lg:basis-[calc((100%_-_4rem)/5)]"
        : "lg:basis-[calc((100%_-_3rem)/4)]";

  const move = (laneIndex: number, direction: "prev" | "next") => {
    const scroller = scrollerRefs.current[laneIndex];
    if (!scroller) return;

    const distance = Math.max(280, scroller.clientWidth * 0.86);
    const delta = direction === "next" ? distance : -distance;
    scroller.scrollBy({ left: delta, behavior: "smooth" });
  };

  useEffect(() => {
    if (isPaused || products.length < 4) return;

    const interval = window.setInterval(() => {
      scrollerRefs.current.forEach((scroller, laneIndex) => {
        if (!scroller) return;

        const laneDirection = laneIndex % 2 === 0 ? carouselDirection : carouselDirection === "left" ? "right" : "left";
        const distance = Math.max(220, scroller.clientWidth * 0.34);
        const delta = laneDirection === "right" ? -distance : distance;
        const maxScroll = scroller.scrollWidth - scroller.clientWidth;

        if (laneDirection === "left" && scroller.scrollLeft >= maxScroll - distance) {
          scroller.scrollTo({ left: 0, behavior: "smooth" });
          return;
        }

        if (laneDirection === "right" && scroller.scrollLeft <= distance) {
          scroller.scrollTo({ left: maxScroll, behavior: "smooth" });
          return;
        }

        scroller.scrollBy({ left: delta, behavior: "smooth" });
      });
    }, intervalBySpeed[animationSpeed]);

    return () => window.clearInterval(interval);
  }, [animationSpeed, carouselDirection, isPaused, products.length]);

  return (
    <div
      className="relative mt-9"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="space-y-7">
        {lanes.map((lane, laneIndex) => (
          <div key={`lane-${laneIndex}`} className="group/lane relative overflow-hidden rounded-sm">
            <CarouselArrow direction="prev" label={`Previous products row ${laneIndex + 1}`} onClick={() => move(laneIndex, "prev")} />
            <CarouselArrow direction="next" label={`Next products row ${laneIndex + 1}`} onClick={() => move(laneIndex, "next")} />
            <div
              ref={(node) => {
                scrollerRefs.current[laneIndex] = node;
              }}
              className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 sm:gap-4 lg:gap-4"
            >
              {lane.map((product) => (
                <div key={product._id} className={`${mobileWidthClass} ${desktopWidthClass} shrink-0 snap-start sm:basis-[calc((100%_-_1rem)/2)]`}>
                  <ProductCard
                    product={product}
                    currency={currency}
                    presentation={isEditorial ? "editorial" : "catalog"}
                    compact={compact}
                    showDescription={showDescription}
                    showCategory={!isEditorial}
                    showSwatches={false}
                    showQuickAdd={!isEditorial && showQuickAdd}
                    showWishlist={showWishlist}
                    showStock={!isEditorial && showStock}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
