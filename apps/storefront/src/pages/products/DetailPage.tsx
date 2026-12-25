import { useLoaderData } from "react-router-dom";
import { ProductDetailExperience } from "../../components/ProductDetailExperience";
import { RecentlyViewed } from "../../components/RecentlyViewed";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { ProductDetailLoaderData } from "./detailLoader";

export { productDetailLoader } from "./detailLoader";

export default function ProductDetailPage() {
  const { product, relatedProducts, settings, zones } = useLoaderData() as ProductDetailLoaderData;
  useDocumentMeta({ title: product.name, description: product.shortDescription || product.description, image: product.images?.[0] });

  return (
    <>
      <ProductDetailExperience product={product} relatedProducts={relatedProducts} settings={settings} zones={zones} />
      <RecentlyViewed currentSlug={product.slug} currency={settings.currencySymbol || settings.currency} />
    </>
  );
}
