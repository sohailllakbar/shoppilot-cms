import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { PageSection } from "../../pages/home/loader";
import { ProductCard } from "../ProductCard";

/** A few groups of products in one place, such as New, Sale and Lawn. */
export function ProductTabs({ section, heading, currency }: { section: PageSection; heading: ReactNode; currency: string }) {
  const id = useId();
  const [chosen, setChosen] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const tabs = section.tabs ?? [];
  const tab = tabs[chosen] ?? tabs[0];
  if (!tab) return null;
  const index = tabs.indexOf(tab);

  const onKeyDown = (event: KeyboardEvent) => {
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const place = (next + tabs.length) % tabs.length;
    setChosen(place);
    listRef.current?.querySelectorAll<HTMLElement>("[role=tab]")[place]?.focus();
  };

  return (
    <section className="bg-white py-10 sm:py-16 lg:py-24">
      {heading}
      {tabs.length > 1 ? (
        <div ref={listRef} role="tablist" aria-label={section.title || "Products"} onKeyDown={onKeyDown} className="no-scrollbar mt-6 flex gap-2 overflow-x-auto px-3 py-1 sm:justify-center sm:px-5">
          {tabs.map((item, place) => (
            <button
              key={`${item.label}-${place}`}
              type="button"
              role="tab"
              id={`${id}-tab-${place}`}
              aria-selected={place === index}
              aria-controls={`${id}-panel`}
              tabIndex={place === index ? 0 : -1}
              onClick={() => setChosen(place)}
              className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 ${place === index ? "border-brand bg-brand text-on-brand" : "border-slate-300 bg-white text-slate-700 hover:border-slate-950"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      <div {...(tabs.length > 1 ? { role: "tabpanel", id: `${id}-panel`, "aria-labelledby": `${id}-tab-${index}` } : {})} className="mx-auto mt-6 max-w-[1500px] px-3 sm:mt-8 sm:px-5 lg:px-8">
        <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {tab.products.map((product) => (
            <ProductCard key={product._id} product={product} currency={currency} presentation="editorial" showDescription={false} showStock={false} />
          ))}
        </div>
        <p className="mt-8 text-center">
          <Link to={tab.categorySlug ? `/categories/${tab.categorySlug}` : "/products"} className="inline-flex min-h-11 items-center border-b border-slate-950 text-sm font-semibold text-slate-950 transition hover:text-slate-600">
            {tab.categorySlug ? `See all ${tab.label}` : "See all products"}
          </Link>
        </p>
      </div>
    </section>
  );
}
