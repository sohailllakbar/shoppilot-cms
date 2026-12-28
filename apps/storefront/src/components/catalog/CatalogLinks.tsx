import { t } from "@shoppilot/shared";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import type { Category } from "../../lib/storefront";

export type CatalogLink = { label: string; to: string };

/** Everything, the sale when there is one, and each category that has something in it. */
export const shopLinks = (categories: Category[], { hasSale = false }: { hasSale?: boolean } = {}): CatalogLink[] => [
  { label: t("All"), to: "/products" },
  ...(hasSale ? [{ label: t("Sale"), to: "/products?sale=true" }] : []),
  ...categories.filter((category) => category.liveProductCount !== 0).map((category) => ({ label: category.name, to: `/categories/${category.slug}` }))
];

/** From one category to the next with one tap. On a phone the row moves with a finger. */
export function CatalogLinks({ links, current, label }: { links: CatalogLink[]; current: string; label: string }) {
  const rowRef = useRef<HTMLUListElement>(null);

  // The open one may lie outside the screen of a phone.
  useEffect(() => {
    const row = rowRef.current;
    const open = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && open) row.scrollLeft = open.offsetLeft - (row.clientWidth - open.clientWidth) / 2;
  }, [current]);

  if (links.length < 3) return null;

  return (
    <nav aria-label={label} className="mx-auto max-w-[1500px] lg:px-10">
      <ul ref={rowRef} className="no-scrollbar relative flex gap-2 overflow-x-auto px-4 py-1 sm:px-6 lg:flex-wrap lg:justify-center lg:px-0">
        {links.map(({ label: name, to }) => (
          <li key={to} className="shrink-0">
            <Link
              to={to}
              aria-current={to === current ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-control border border-slate-300 px-4 text-sm text-slate-800 transition-colors hover:border-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 aria-[current]:border-brand aria-[current]:bg-brand aria-[current]:text-on-brand"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
