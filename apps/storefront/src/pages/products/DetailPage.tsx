import { useLoaderData } from "react-router-dom";
import { ProductDetailExperience } from "../../components/ProductDetailExperience";
import { StorefrontShell } from "../../components/StorefrontHeader";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { ProductDetailLoaderData } from "./detailLoader";

export { productDetailLoader } from "./detailLoader";

export default function ProductDetailPage() {
  const { product, relatedProducts, settings } = useLoaderData() as ProductDetailLoaderData;
  useDocumentMeta({ title: product.name, description: product.shortDescription || product.description });

  return (
    <StorefrontShell label={product.name}>
      <ProductDetailExperience product={product} relatedProducts={relatedProducts} settings={settings} />
    </StorefrontShell>
  );
}
