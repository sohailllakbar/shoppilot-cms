import type { Metadata } from "next";
import { ProductPageEditor } from "./ProductPageEditor";

export const metadata: Metadata = { title: "Product page" };

export default function ProductDetailBuilderPage() {
  return <ProductPageEditor />;
}
