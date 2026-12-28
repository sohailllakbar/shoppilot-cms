import { articleCard, t } from "@shoppilot/shared";
import { ArticleCards } from "@shoppilot/shared/react";
import { useLoaderData } from "react-router-dom";
import { ProductDetailExperience } from "../../components/ProductDetailExperience";
import { RecentlyViewed } from "../../components/RecentlyViewed";
import { renderRouterLink } from "../../components/renderRouterLink";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { ProductDetailLoaderData } from "./detailLoader";

export default function ProductDetailPage() {
  const { product, sets, offers, articles, relatedProducts, settings, zones } = useLoaderData() as ProductDetailLoaderData;
  useDocumentMeta({ title: product.name, description: product.shortDescription || product.description, image: product.images?.[0] });

  return (
    <>
      <ProductDetailExperience product={product} sets={sets} offers={offers} relatedProducts={relatedProducts} settings={settings} zones={zones} />
      {articles.length ? <div className="border-t border-slate-200"><ArticleCards heading={{ title: t("From the journal") }} items={articles.map((article) => articleCard(article, settings.timezone))} renderLink={renderRouterLink} /></div> : null}
      <RecentlyViewed currentSlug={product.slug} currency={settings.currencySymbol || settings.currency} />
    </>
  );
}
