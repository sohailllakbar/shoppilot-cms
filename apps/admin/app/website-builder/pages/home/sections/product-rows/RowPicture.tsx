import { savingsText } from "@shoppilot/shared";
import { SectionHeading, type SectionHeadingProps } from "@shoppilot/shared/react";
import { useMoney } from "../../../../../lib/useMoney";
import type { Device } from "../../../../PreviewBox";

export type RowProduct = { _id: string; name: string; price: number; discountPrice?: number | null; images: string[]; saleLabel?: string; shortDescription?: string; stock: number };

export type RowPictureProps = {
  device: Device;
  heading: SectionHeadingProps;
  linkText: string;
  /** How many stand side by side on a phone and on a computer. */
  columns: { mobile: number; desktop: number };
  /** The products beside each other. More than one group: each has its own row to swipe. */
  rowsOfProducts: RowProduct[][];
  isGrid: boolean;
  showHeart: boolean;
  showQuickAdd: boolean;
  showDescription: boolean;
  showStock: boolean;
};

/** A row of products as the store draws it. The store's own card needs a basket and a wishlist, so this is a true picture of it. */
export function RowPicture({
  device,
  heading,
  linkText,
  columns,
  rowsOfProducts,
  isGrid,
  showHeart,
  showQuickAdd,
  showDescription,
  showStock
}: RowPictureProps) {
  const { formatMoney } = useMoney();
  const inRow = device === "mobile" ? columns.mobile : device === "tablet" ? 3 : columns.desktop;
  const isPhone = device === "mobile";
  const small = { fontSize: 13, lineHeight: "20px", color: "#475569" } as const;

  return (
    <div style={{ containerType: "inline-size", background: "rgb(var(--page))", color: "rgb(var(--grey-900))", padding: isPhone ? "48px 12px" : device === "tablet" ? "64px 24px" : "80px 32px" }}>
      <div style={{ position: "relative" }}>
        <SectionHeading {...heading} />
        {linkText && !isPhone ? <span style={{ position: "absolute", right: 0, bottom: 4, fontSize: 14, fontWeight: 500, textDecoration: "underline", textUnderlineOffset: 4 }}>{linkText}</span> : null}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${inRow}, minmax(0, 1fr))`, gap: isPhone ? "32px 12px" : "40px 20px", marginTop: isPhone ? 24 : 36 }}>
        {rowsOfProducts.flatMap((products) => (isGrid ? products : products.slice(0, inRow))).map((product) => {
          const savings = savingsText(product.price, product.discountPrice);
          return (
            <div key={product._id} style={{ minWidth: 0 }}>
              <div style={{ position: "relative", aspectRatio: "var(--card-ratio)", overflow: "hidden", borderRadius: "var(--radius-photo)", background: "rgb(var(--photo-ground))" }}>
                {product.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.images[0]} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : null}
                <div style={{ position: "absolute", left: 12, top: 12, display: "grid", gap: 4, justifyItems: "start", fontSize: 11, fontWeight: 600, lineHeight: "16px" }}>
                  {product.saleLabel ? <span style={{ background: "rgb(var(--accent))", color: "rgb(var(--on-accent))", padding: "4px 8px", borderRadius: "var(--radius-control)" }}>{product.saleLabel}</span> : null}
                  {savings ? <span style={{ background: "#ffffff", color: "#b91c1c", padding: "4px 8px", borderRadius: "var(--radius-control)" }}>{savings}</span> : null}
                </div>
                {showHeart ? <Round place={{ right: 8, top: 8 }} path="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" /> : null}
                {showQuickAdd && isPhone ? <Round place={{ right: 8, bottom: 8 }} path="M12 5v14M5 12h14" /> : null}
              </div>
              <div style={{ marginTop: 12, fontSize: 15, lineHeight: "20px" }}>{product.name}</div>
              {showDescription && product.shortDescription ? <div style={{ ...small, marginTop: 4 }}>{product.shortDescription}</div> : null}
              <div style={{ marginTop: 4, fontSize: 14, lineHeight: "20px" }}>
                <span style={{ fontWeight: 600, color: savings ? "#b91c1c" : "#0f172a" }}>{formatMoney(product.discountPrice ?? product.price)}</span>{" "}
                {savings ? <s style={{ fontSize: 13, color: "#64748b" }}>{formatMoney(product.price)}</s> : null}
              </div>
              {showStock ? <div style={{ ...small, marginTop: 4 }}>{product.stock} left</div> : null}
            </div>
          );
        })}
      </div>
      {linkText && isPhone ? <div style={{ marginTop: 32, minHeight: 52, display: "grid", placeItems: "center", border: "1px solid #111827", borderRadius: "var(--radius-button)", fontSize: 13, fontWeight: 600, letterSpacing: ".12em", textTransform: "uppercase" }}>{linkText}</div> : null}
    </div>
  );
}

function Round({ place, path }: { place: Record<string, number>; path: string }) {
  return (
    <span style={{ position: "absolute", ...place, display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 999, background: "#ffffff" }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#111827" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </span>
  );
}
