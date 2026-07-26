import { notFound } from "next/navigation";
import { ProductDetailExperience } from "../../components/ProductDetailExperience";
import { StorefrontShell } from "../../components/StorefrontHeader";
import { getRequestStoreSlug } from "../../lib/server-fetch";
import { storeSlugHeaderName } from "../../lib/store-slug";
import { withStoreCacheKey } from "../../lib/storefront";

type ApiResponse<TData> = {
  success: boolean;
  message: string;
  data?: TData;
};

type Category = {
  _id: string;
  name: string;
  slug: string;
};

type Product = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  category: string | Category | null;
  price: number;
  discountPrice: number | null;
  images: string[];
  sizes: string[];
  colors: string[];
  attributes?: ProductAttributeValue[];
  options?: ProductOption[];
  variants?: ProductVariant[];
  stock: number;
  sku: string;
  tags: string[];
  isFeatured: boolean;
  isActive: boolean;
  saleLabel: string;
};

type ProductAttributeValue = {
  id: string;
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "boolean" | "select" | "multiSelect" | "color" | "measurement" | "url";
  groupLabel?: string;
  value?: string | number | boolean | string[] | null;
  measurement?: { value: number; unit: string } | null;
  unit?: string;
  showOnStorefront?: boolean;
  order?: number;
};

type ProductOptionChoice = {
  id: string;
  label: string;
  value: string;
  colorHex?: string;
  image?: string;
  order?: number;
  enabled?: boolean;
};

type ProductOption = {
  id: string;
  name: string;
  key: string;
  type: "select" | "button" | "color";
  required?: boolean;
  showOnStorefront?: boolean;
  supportLabel?: string;
  supportUrl?: string;
  order?: number;
  choices: ProductOptionChoice[];
  source?: "definition" | "legacy" | "custom";
};

type ProductVariantOptionValue = {
  optionId: string;
  optionLabel: string;
  valueId: string;
  valueLabel: string;
};

type ProductVariant = {
  id: string;
  title: string;
  optionSignature: string;
  optionValues: ProductVariantOptionValue[];
  sku?: string;
  price?: number | null;
  discountPrice?: number | null;
  stock: number;
  image?: string;
  enabled?: boolean;
};

type Settings = {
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
  productPageMediaLayout?: "thumbs_left" | "thumbs_bottom" | "clean";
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

type ProductPageInfoSection = {
  id: "description" | "sizeGuide" | "shipping" | "returns" | "care" | "specifications" | "faqs" | "reviews" | "dynamicAttributes";
  enabled?: boolean;
  order?: number;
  label?: string;
  displayMode?: "accordion" | "tabs" | "stacked" | "cards" | "spec_table";
  defaultOpen?: boolean;
  content?: string;
  settings?: Record<string, unknown>;
};

type ProductPageTrustBlock = {
  id: "delivery" | "returns" | "secureCheckout" | "support" | "guarantee" | "payment";
  enabled?: boolean;
  order?: number;
  title?: string;
  text?: string;
  icon?: "truck" | "refresh" | "shield" | "support" | "badge" | "payment";
  settings?: Record<string, unknown>;
};

type ProductInfoBlockId =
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

type ProductInfoBlock = {
  id: ProductInfoBlockId;
  enabled?: boolean;
  order?: number;
  customLabel?: string;
  settings?: Record<string, unknown>;
};

type SettingsResponse = {
  settings: Settings;
};

type ProductListResponse = {
  items: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type RouteParams = {
  slug: string;
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const apiTimeoutMs = 3500;
const fallbackSettings: Settings = {
  storeName: "Store",
  storeTagline: "Curated fashion for everyday style",
  logo: "",
  currency: "PKR",
  currencySymbol: "PKR",
  deliveryFee: 0,
  freeDeliveryThreshold: 0,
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
  productPageRelatedEyebrow: "Complete the look",
  productPageRelatedDescription: "Explore pieces selected from the same collection or category.",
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
  productPageCareInfoText: "Follow the product label and handle delicate materials with care.",
  productPageShowShippingInfo: true,
  productPageShippingInfoTitle: "Delivery and exchange",
  productPageShippingInfoText: "Orders are prepared with care and delivered through the store delivery setup. Exchange support is available for eligible items.",
  productPageShowAskQuestion: true,
  productPageTrustBlockLayout: "compact",
  productPageTrustBlocks: [
    { id: "delivery", enabled: true, order: 0, title: "Delivery", text: "Fast delivery options are shown at checkout.", icon: "truck" },
    { id: "returns", enabled: true, order: 1, title: "Returns & exchange", text: "Eligible items can be exchanged according to store policy.", icon: "refresh" },
    { id: "secureCheckout", enabled: true, order: 2, title: "Secure checkout", text: "Order details and payment steps are handled safely.", icon: "shield" },
    { id: "support", enabled: true, order: 3, title: "Product support", text: "Need help choosing? Contact support before ordering.", icon: "support" },
    { id: "guarantee", enabled: false, order: 4, title: "Quality checked", text: "Products are checked before dispatch.", icon: "badge" },
    { id: "payment", enabled: true, order: 5, title: "Payment options", text: "Available payment methods appear during checkout.", icon: "payment" }
  ],
  productPageShowAttributes: true,
  productPageAttributesTitle: "Specifications",
  productPageAttributesDisplayMode: "table",
  productPageShowAttributeGroups: true,
  productPageShowVariantSummary: true,
  productPageVariantSummaryLabel: "Selected options",
  productPageMobileAttributesMode: "accordion",
  productPageInfoBlocks: []
};

const fetchApi = async <TData,>(path: string, fallback: TData) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), apiTimeoutMs);

  try {
    const storeSlug = await getRequestStoreSlug();
    const response = await fetch(`${apiBaseUrl}${withStoreCacheKey(path, storeSlug)}`, {
      next: { revalidate: 60 },
      signal: controller.signal,
      headers: storeSlug ? { [storeSlugHeaderName]: storeSlug } : undefined
    });
    const payload = (await response.json()) as ApiResponse<TData>;
    if (!response.ok || !payload.success || !payload.data) return fallback;
    return payload.data;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timeout);
  }
};

const categoryId = (category: Product["category"]) => (typeof category === "string" ? category : category?._id ?? "");

export default async function ProductDetailPage({ params }: { params: Promise<RouteParams> }) {
  const { slug } = await params;
  const searchQuery = new URLSearchParams({ page: "1", limit: "12", isActive: "true", search: slug });
  const [settingsData, productsData] = await Promise.all([
    fetchApi<SettingsResponse>("/api/settings", { settings: fallbackSettings }),
    fetchApi<ProductListResponse>(`/api/products?${searchQuery.toString()}`, {
      items: [],
      pagination: { page: 1, limit: 12, total: 0, totalPages: 1 }
    })
  ]);
  const settings = { ...fallbackSettings, ...settingsData.settings };
  const product = productsData.items.find((item) => item.slug === slug || item._id === slug);

  if (!product || !product.isActive) notFound();

  const category = categoryId(product.category);
  const relatedLimit = Math.min(12, Math.max(1, settings.productPageRelatedLimit ?? 4));
  const relatedSource = settings.productPageRelatedSource || "same_category";
  const relatedQuery = new URLSearchParams({ page: "1", limit: String(relatedLimit + 1), isActive: "true" });
  if (relatedSource === "same_category" && category) relatedQuery.set("category", category);
  if (relatedSource === "featured") relatedQuery.set("isFeatured", "true");
  const relatedData = await fetchApi<ProductListResponse>(`/api/products?${relatedQuery.toString()}`, {
    items: [],
    pagination: { page: 1, limit: relatedLimit + 1, total: 0, totalPages: 1 }
  });
  const relatedProducts = relatedData.items.filter((item) => item._id !== product._id).slice(0, relatedLimit);

  return (
    <StorefrontShell label={product.name}>
      <ProductDetailExperience product={product} relatedProducts={relatedProducts} settings={settings} />
    </StorefrontShell>
  );
}
