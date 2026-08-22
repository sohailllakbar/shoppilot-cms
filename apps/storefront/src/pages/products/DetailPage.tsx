import { useLoaderData } from "react-router-dom";
import { ProductDetailExperience } from "../../components/ProductDetailExperience";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { ProductDetailLoaderData } from "./detailLoader";

export { productDetailLoader } from "./detailLoader";

export default function ProductDetailPage() {
  const { product, relatedProducts, settings } = useLoaderData() as ProductDetailLoaderData;
  useDocumentMeta({ title: product.name, description: product.shortDescription || product.description });

  return (
    <>
      <ProductDetailExperience product={product} relatedProducts={relatedProducts} settings={settings} />
    </>
  );
}
