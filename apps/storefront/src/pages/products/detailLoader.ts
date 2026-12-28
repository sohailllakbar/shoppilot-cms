import type { JournalArticle, PublicDeliveryZone } from "@shoppilot/shared";
import { fetchStorefrontApi, type Product, type ProductOffer, type ProductSet, loadStorefrontApi } from "../../lib/storefront";

export type ProductPageTrustBlock = {
  id: "delivery" | "returns" | "secureCheckout" | "support" | "guarantee" | "payment";
  enabled?: boolean;
  order?: number;
  title?: string;
  text?: string;
  icon?: "truck" | "refresh" | "shield" | "support" | "badge" | "payment";
  settings?: Record<string, unknown>;
};

export type ProductInfoBlockId =
  | "productLabel"
  | "title"
  | "shortDescription"
  | "price"
  | "discountBadge"
  | "category"
  | "sku"
  | "tags"
  | "stockStatus"
  | "wishlist"
  | "supportLink";

export type ProductInfoBlock = {
  id: ProductInfoBlockId;
  enabled?: boolean;
  order?: number;
  customLabel?: string;
  settings?: Record<string, unknown>;
};

export type ProductPageInfoSection = {
  id: "description" | "sizeGuide" | "shipping" | "returns" | "care" | "specifications" | "faqs" | "reviews" | "dynamicAttributes";
  enabled?: boolean;
  order?: number;
  label?: string;
  displayMode?: "accordion" | "tabs" | "stacked" | "cards" | "spec_table";
  defaultOpen?: boolean;
  content?: string;
  settings?: Record<string, unknown>;
};

export type DetailSettings = {
  timezone?: string;
  storeName: string;
  storeTagline: string;
  logo: string;
  currency: string;
  currencySymbol: string;
  deliveryFee?: number;
  freeDeliveryThreshold?: number;
  cashOnDeliveryEnabled?: boolean;
  returnPolicyUrl?: string;
  productPageTemplate?: "balanced" | "editorial" | "compact";
  productPageBreadcrumbStyle?: "minimal" | "boutique" | "editorial";
  productPageMediaLayout?: "thumbs_left" | "thumbs_bottom" | "clean" | "grid";
  productPageImageFit?: "cover" | "contain";
  productPageImageAspectRatio?: "portrait" | "square" | "landscape" | "natural";
  productPageZoomMode?: "hover" | "click" | "disabled";
  productPageShowThumbnails?: boolean;
  productPageBadgePosition?: "top_left" | "top_right" | "bottom_left" | "bottom_right";
  productPageMobileGalleryMode?: "thumbnails" | "swipe_only";
  productPageInfoStyle?: "clean" | "card" | "editorial";
  productPagePrimaryCtaLabel?: string;
  productPageShowBuyNow?: boolean;
  productPageBuyNowLabel?: string;
  productPageShowWishlistButton?: boolean;
  productPageWishlistLabel?: string;
  productPageShowQuantitySelector?: boolean;
  productPageCartFeedbackStyle?: "inline" | "toast" | "redirect";
  productPageSoldOutLabel?: string;
  productPageShowLowStockMessage?: boolean;
  productPageLowStockThreshold?: number;
  productPagePurchaseButtonLayout?: "stacked" | "inline";
  productPagePurchaseButtonSize?: "compact" | "standard" | "large";
  productPageBackLinkLabel?: string;
  productPageProductLabel?: string;
  productPageRelatedTitle?: string;
  productPageRelatedEyebrow?: string;
  productPageRelatedDescription?: string;
  productPageRelatedSource?: "same_category" | "latest" | "featured";
  productPageRelatedLimit?: number;
  productPageRelatedLayout?: "grid" | "carousel";
  productPageRelatedDesktopColumns?: number;
  productPageRelatedMobileColumns?: number;
  productPageRelatedShowPrice?: boolean;
  productPageRelatedShowWishlist?: boolean;
  productPageRelatedShowViewAll?: boolean;
  productPageStickyBuyEnabled?: boolean;
  productPageShowTrustNotes?: boolean;
  productPageShowRelatedProducts?: boolean;
  productPageDefaultProductType?: "general" | "clothing" | "shoes" | "handbag" | "accessories";
  productPageShowSizeGuide?: boolean;
  productPageSizeGuideLabel?: string;
  productPageSizeGuideUrl?: string;
  productPageShowSku?: boolean;
  productPageShowCategoryMeta?: boolean;
  productPageShowTags?: boolean;
  productPageShowCareInfo?: boolean;
  productPageCareInfoTitle?: string;
  productPageCareInfoText?: string;
  productPageShowShippingInfo?: boolean;
  productPageShippingInfoTitle?: string;
  productPageShippingInfoText?: string;
  productPageShowAskQuestion?: boolean;
  productPageTrustBlockLayout?: "compact" | "cards" | "inline";
  productPageTrustBlocks?: ProductPageTrustBlock[];
  productPageShowAttributes?: boolean;
  productPageAttributesTitle?: string;
  productPageAttributesDisplayMode?: "table" | "stacked" | "accordion";
  productPageShowAttributeGroups?: boolean;
  productPageShowVariantSummary?: boolean;
  productPageVariantSummaryLabel?: string;
  productPageMobileAttributesMode?: "accordion" | "stacked";
  productPageInfoBlocks?: ProductInfoBlock[];
  productPageInfoSections?: ProductPageInfoSection[];
};

export type SettingsResponse = {
  settings: DetailSettings;
};

export type ProductListResponse = {
  items: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export const fallbackSettings: DetailSettings = {
  storeName: "Store",
  storeTagline: "",
  logo: "",
  currency: "PKR",
  currencySymbol: "PKR",
  cashOnDeliveryEnabled: true,
  returnPolicyUrl: "",
  productPageTemplate: "balanced",
  productPageBreadcrumbStyle: "minimal",
  productPageMediaLayout: "thumbs_left",
  productPageImageFit: "cover",
  productPageImageAspectRatio: "portrait",
  productPageZoomMode: "hover",
  productPageShowThumbnails: true,
  productPageBadgePosition: "top_left",
  productPageMobileGalleryMode: "thumbnails",
  productPageInfoStyle: "clean",
  productPagePrimaryCtaLabel: "Add to bag",
  productPageShowBuyNow: true,
  productPageBuyNowLabel: "Buy it now",
  productPageShowWishlistButton: true,
  productPageWishlistLabel: "Wishlist",
  productPageShowQuantitySelector: true,
  productPageCartFeedbackStyle: "inline",
  productPageSoldOutLabel: "Sold out",
  productPageShowLowStockMessage: true,
  productPageLowStockThreshold: 5,
  productPagePurchaseButtonLayout: "stacked",
  productPagePurchaseButtonSize: "standard",
  productPageBackLinkLabel: "Back to products",
  productPageProductLabel: "Product detail",
  productPageRelatedTitle: "You may also like",
  productPageRelatedEyebrow: "",
  productPageRelatedDescription: "",
  productPageRelatedSource: "same_category",
  productPageRelatedLimit: 4,
  productPageRelatedLayout: "grid",
  productPageRelatedDesktopColumns: 4,
  productPageRelatedMobileColumns: 2,
  productPageRelatedShowPrice: true,
  productPageRelatedShowWishlist: true,
  productPageRelatedShowViewAll: true,
  productPageStickyBuyEnabled: true,
  productPageShowTrustNotes: true,
  productPageShowRelatedProducts: true,
  productPageDefaultProductType: "clothing",
  productPageShowSizeGuide: true,
  productPageSizeGuideLabel: "Size guide",
  productPageSizeGuideUrl: "",
  productPageShowSku: true,
  productPageShowCategoryMeta: true,
  productPageShowTags: true,
  productPageShowCareInfo: true,
  productPageCareInfoTitle: "Care instructions",
  productPageCareInfoText: "",
  productPageShowShippingInfo: true,
  productPageShippingInfoTitle: "",
  productPageShippingInfoText: "",
  productPageShowAskQuestion: true,
  productPageTrustBlockLayout: "compact",
  productPageTrustBlocks: [
    { id: "delivery", enabled: true, order: 0, title: "Delivery", text: "", icon: "truck" },
    { id: "returns", enabled: true, order: 1, title: "Returns & exchange", text: "", icon: "refresh" },
    { id: "secureCheckout", enabled: true, order: 2, title: "Secure checkout", text: "Order details and payment steps are handled safely.", icon: "shield" },
    { id: "support", enabled: true, order: 3, title: "Product support", text: "Need help choosing? Contact support before ordering.", icon: "support" },
    { id: "guarantee", enabled: false, order: 4, title: "Quality checked", text: "Products are checked before dispatch.", icon: "badge" },
    { id: "payment", enabled: true, order: 5, title: "Payment options", text: "", icon: "payment" }
  ],
  productPageShowAttributes: true,
  productPageAttributesTitle: "Specifications",
  productPageAttributesDisplayMode: "table",
  productPageShowAttributeGroups: true,
  productPageShowVariantSummary: false,
  productPageVariantSummaryLabel: "Selected options",
  productPageMobileAttributesMode: "accordion",
  productPageInfoBlocks: []
};

const categoryId = (category: Product["category"]) => (typeof category === "string" ? category : category?._id ?? "");

export type ProductDetailLoaderData = {
  product: Product;
  /** Sets with this product in them that can be bought now. */
  sets: ProductSet[];
  offers: ProductOffer[];
  /** The newest that talk about this product. */
  articles: JournalArticle[];
  /** Arrives later: the product itself must not wait for the suggestions under it. */
  relatedProducts: Promise<Product[]>;
  settings: DetailSettings;
  /** Null when the delivery cities could not be loaded. */
  zones: PublicDeliveryZone[] | null;
};

export async function productDetailLoader({ params }: { params: { slug?: string } }): Promise<ProductDetailLoaderData> {
  const slug = params.slug ?? "";
  const [settingsData, { zones }, { product, sets = [], offers = [], articles = [] }] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: fallbackSettings }),
    // Null means unknown: then the page names no delivery price at all.
    fetchStorefrontApi<{ zones: PublicDeliveryZone[] | null }>("/api/shipping/zones/active", { zones: null }),
    loadStorefrontApi<{ product: Product | null; sets?: ProductSet[]; offers?: ProductOffer[]; articles?: JournalArticle[] }>(`/api/products/slug/${encodeURIComponent(slug)}`, { product: null })
  ]);
  const settings = { ...fallbackSettings, ...settingsData.settings };

  if (!product) {
    throw new Response("Not Found", { status: 404 });
  }

  const category = categoryId(product.category);
  const relatedLimit = Math.min(12, Math.max(1, settings.productPageRelatedLimit ?? 4));
  const relatedSource = settings.productPageRelatedSource || "same_category";
  const relatedQuery = new URLSearchParams({ page: "1", limit: String(relatedLimit + 1), isActive: "true" });
  if (relatedSource === "same_category" && category) relatedQuery.set("category", category);
  if (relatedSource === "featured") relatedQuery.set("isFeatured", "true");
  const relatedProducts = fetchStorefrontApi<ProductListResponse>(`/api/products?${relatedQuery.toString()}`, {
    items: [],
    pagination: { page: 1, limit: relatedLimit + 1, total: 0, totalPages: 1 }
  }).then((data) => data.items.filter((item) => item._id !== product._id).slice(0, relatedLimit));

  return { product, sets, offers, articles, relatedProducts, settings, zones };
}
