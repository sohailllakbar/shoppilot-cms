import Link from "next/link";
import Image from "next/image";
import { HeroSection, type PublicHero } from "./components/HeroSection";
import { NewsletterSignup } from "./components/NewsletterSignup";
import { ProductCard } from "./components/ProductCard";
import { ProductRowCarousel } from "./components/ProductRowCarousel";
import { StorefrontFooter } from "./components/StorefrontFooter";
import { StorefrontHeader } from "./components/StorefrontHeader";
import { getRequestStoreSlug } from "./lib/server-fetch";
import { storeSlugHeaderName } from "./lib/store-slug";
import { withStoreCacheKey } from "./lib/storefront";

type ApiResponse<TData> = {
  success: boolean;
  message: string;
  data?: TData;
};

type Settings = {
  storeName: string;
  storeTagline: string;
  storeDescription: string;
  storeEmail: string;
  supportEmail: string;
  storePhone: string;
  storeAddress: string;
  logo: string;
  headerLogoEnabled: boolean;
  headerStoreNameEnabled: boolean;
  headerSearchEnabled: boolean;
  headerAccountEnabled: boolean;
  headerWishlistEnabled: boolean;
  headerCartEnabled: boolean;
  headerCartLabel: string;
  primaryColor: string;
  secondaryColor: string;
  currency: string;
  currencySymbol: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  cashOnDeliveryEnabled: boolean;
  onlinePaymentEnabled: boolean;
  copyrightText: string;
};

type SettingsResponse = {
  settings: Settings;
};

type Category = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
};

type Collection = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  mobileImage?: string;
  isActive: boolean;
  sortOrder?: number;
};

type Product = {
  _id: string;
  name: string;
  slug: string;
  shortDescription: string;
  category: string | Pick<Category, "_id" | "name" | "slug"> | null;
  price: number;
  discountPrice: number | null;
  images: string[];
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
  saleLabel: string;
};

type Banner = {
  _id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  mobileImage: string;
  buttonText: string;
  buttonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  textColor: string;
  backgroundColor: string;
  overlayColor: string;
  overlayOpacity: number;
};

type Testimonial = {
  _id: string;
  customerName?: string | null;
  rating: number;
  title?: string | null;
  comment?: string | null;
  images?: string[] | null;
  product?: string | Pick<Product, "_id" | "name" | "slug" | "images"> | null;
};

type PageSection = {
  _id: string;
  type: "hero" | "collection_grid" | "category_grid" | "product_grid" | "banner" | "content" | "reviews" | "faqs" | "newsletter";
  title: string;
  subtitle: string;
  description: string;
  image: string;
  buttonText: string;
  buttonLink: string;
  dataSource: "manual" | "featured_products" | "latest_products" | "sale_products" | "category_products" | "collections" | "categories" | "reviews" | "faqs";
  linkedCategory: Category | string | null;
  linkedProducts: Product[];
  linkedBanner: Banner | null;
  layout: "grid" | "carousel" | "split" | "full_bleed" | "compact";
  sortOrder: number;
  isActive: boolean;
  settings?: {
    titleDisplayMode?: "hidden" | "always" | "hover";
    desktopColumns?: "2" | "3" | "4" | "5";
    mobileColumns?: "1" | "2";
    aspectRatio?: "4/5" | "3/4" | "1/1" | "4/3";
    overlayStrength?: "light" | "medium" | "dark";
    showButton?: boolean;
    showDescription?: boolean;
    cardDensity?: "editorial" | "standard" | "compact";
    showQuickAdd?: boolean;
    showWishlist?: boolean;
    showStock?: boolean;
    animateCards?: boolean;
    rowLayout?: "carousel" | "grid";
    animationSpeed?: "slow" | "normal" | "fast";
    carouselDirection?: "left" | "right";
    carouselRows?: "1" | "2" | "3";
    productsPerRow?: "6" | "8" | "10" | "12";
    imageFit?: "cover" | "contain";
    imageFocalPoint?: "center" | "top" | "bottom" | "left" | "right";
    headingAlign?: "left" | "center";
    gridGap?: "compact" | "normal" | "spacious";
    borderRadius?: "small" | "medium" | "large";
    sectionWidth?: "full" | "wide" | "contained";
    cardStyle?: "editorial" | "boutique" | "minimal";
    preset?: "sale" | "collection" | "seasonal" | "shipping" | "image_only";
    headline?: string;
    mobileImage?: string;
    imageAlt?: string;
    secondaryButtonText?: string;
    secondaryButtonLink?: string;
    bannerLayout?: "overlay" | "split" | "centered" | "minimal";
    bannerHeight?: "compact" | "standard" | "tall";
    textPosition?: "left" | "center" | "right";
    textColorMode?: "light" | "dark";
    buttonStyle?: "solid" | "outline" | "minimal";
    openInNewTab?: boolean;
    testimonialLayout?: "cards" | "editorial" | "compact";
    testimonialLimit?: number;
    testimonialMotion?: "showcase" | "marquee" | "float" | "static";
    testimonialTone?: "warm" | "light" | "dark";
    testimonialSpeed?: "slow" | "normal" | "fast";
    newsletterLayout?: "editorial" | "split" | "minimal";
    newsletterTone?: "dark" | "light" | "soft";
    incentiveText?: string;
    privacyText?: string;
    emailPlaceholder?: string;
    submitButtonText?: string;
    showIncentive?: boolean;
  };
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const apiTimeoutMs = 3500;

const fallbackSettings: Settings = {
  storeName: "Store",
  storeTagline: "Products selected for your customers",
  storeDescription: "A configurable storefront for curated products, reliable delivery, and simple checkout.",
  storeEmail: "support@shoppilot.local",
  supportEmail: "support@shoppilot.local",
  storePhone: "",
  storeAddress: "",
  logo: "",
  headerLogoEnabled: true,
  headerStoreNameEnabled: true,
  headerSearchEnabled: true,
  headerAccountEnabled: true,
  headerWishlistEnabled: true,
  headerCartEnabled: true,
  headerCartLabel: "Basket",
  primaryColor: "#111827",
  secondaryColor: "#2563eb",
  currency: "PKR",
  currencySymbol: "PKR",
  deliveryFee: 0,
  freeDeliveryThreshold: 0,
  cashOnDeliveryEnabled: true,
  onlinePaymentEnabled: false,
  copyrightText: ""
};

const fallbackHeroImage = "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1800&q=80";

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

const formatMoney = (value: number, settings: Settings) => `${settings.currencySymbol || settings.currency} ${new Intl.NumberFormat("en-PK").format(value)}`;

const createDefaultTestimonialsSection = (): PageSection => ({
  _id: "default-home-testimonials",
  type: "reviews",
  title: "Style Customers Trust",
  subtitle: "Verified reviews",
  description: "Real feedback from shoppers who chose the latest fashion picks.",
  image: "",
  buttonText: "",
  buttonLink: "",
  dataSource: "reviews",
  linkedCategory: null,
  linkedProducts: [],
  linkedBanner: null,
  layout: "grid",
  sortOrder: 999,
  isActive: true,
  settings: {
    testimonialLayout: "editorial",
    testimonialLimit: 6,
    testimonialMotion: "showcase",
    testimonialTone: "light",
    testimonialSpeed: "normal",
    headingAlign: "center",
    showDescription: true
  }
});

const createDefaultNewsletterSection = (): PageSection => ({
  _id: "default-home-newsletter",
  type: "newsletter",
  title: "Join the Style List",
  subtitle: "Members First",
  description: "Get private drops, styling edits, and early access offers before they reach the storefront.",
  image: "",
  buttonText: "Subscribe",
  buttonLink: "",
  dataSource: "manual",
  linkedCategory: null,
  linkedProducts: [],
  linkedBanner: null,
  layout: "split",
  sortOrder: 1000,
  isActive: true,
  settings: {
    newsletterLayout: "editorial",
    newsletterTone: "dark",
    incentiveText: "Early access to new arrivals, limited edits, and seasonal sale previews.",
    privacyText: "No spam. Just curated fashion notes and store offers.",
    emailPlaceholder: "Enter your email address",
    submitButtonText: "Subscribe",
    showIncentive: true
  }
});

export default async function HomePage() {
  const [settingsResponse, bannersData, categoriesData, collectionsData, productsData, featuredData, sectionsData, heroData, testimonialsData] = await Promise.all([
    fetchApi<SettingsResponse>("/api/settings", { settings: fallbackSettings }),
    fetchApi<{ banners: Banner[] }>("/api/banners/active?position=homepage_hero", { banners: [] }),
    fetchApi<{ items: Category[] }>("/api/categories?page=1&limit=8", { items: [] }),
    fetchApi<{ collections: Collection[] }>("/api/collections?page=1&limit=8&isActive=true", { collections: [] }),
    fetchApi<{ items: Product[] }>("/api/products?page=1&limit=40&isActive=true", { items: [] }),
    fetchApi<{ items: Product[] }>("/api/products?page=1&limit=40&isActive=true&isFeatured=true", { items: [] }),
    fetchApi<{ sections: PageSection[] }>("/api/page-sections/active?pageKey=home", { sections: [] }),
    fetchApi<{ hero: PublicHero | null }>("/api/cms/public/pages/home/sections/hero", { hero: null }),
    fetchApi<{ reviews: Testimonial[] }>("/api/reviews/testimonials?limit=6", { reviews: [] })
  ]);

  const settings = { ...fallbackSettings, ...settingsResponse.settings };
  const hero = bannersData.banners[0];
  const products = featuredData.items.length ? featuredData.items : productsData.items;
  const latestProducts = productsData.items;
  const featuredProducts = featuredData.items;
  const categories = categoriesData.items.filter((category) => category.isActive !== false);
  const collections = collectionsData.collections.filter((collection) => collection.isActive !== false);
  const heroImage = hero?.image || hero?.mobileImage || products[0]?.images[0] || fallbackHeroImage;
  const heroTitle = hero?.title || settings.storeName;
  const heroSubtitle = hero?.subtitle || settings.storeTagline;
  const heroDescription = hero?.description || settings.storeDescription;
  const sections = sectionsData.sections.filter((section) => section.type !== "hero");
  const cmsHero = heroData.hero;
  const testimonials = testimonialsData.reviews;
  const displaySections = [
    ...sections,
    ...(testimonials.length && !sections.some((section) => section.type === "reviews") ? [createDefaultTestimonialsSection()] : []),
    ...(!sections.some((section) => section.type === "newsletter") ? [createDefaultNewsletterSection()] : [])
  ].sort((left, right) => left.sortOrder - right.sortOrder);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f8f6f2] text-slate-950">
      <StorefrontHeader label={settings.storeName} />

      {displaySections.length ? (
        <>
          <HeroSection hero={cmsHero} />
          {displaySections.map((section) => (
            <DynamicSection key={section._id} section={section} settings={settings} categories={categories} collections={collections} products={products} latestProducts={latestProducts} featuredProducts={featuredProducts} testimonials={testimonials} heroImage={heroImage} />
          ))}
          <StorefrontFooter />
        </>
      ) : (
        <>

      {cmsHero ? (
        <HeroSection hero={cmsHero} />
      ) : (
      <section className="relative isolate overflow-hidden bg-slate-950">
        <div className="absolute inset-0">
          <Image src={heroImage} alt={heroTitle} fill sizes="100vw" priority unoptimized className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/20" />
        </div>
        <div className="relative mx-auto grid min-h-[540px] max-w-7xl content-end px-4 pb-12 pt-28 sm:min-h-[620px] sm:px-6 sm:pb-16 lg:min-h-[680px] lg:px-8 lg:pb-20">
          <div className="max-w-3xl text-white">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-white/75 sm:text-sm">{heroSubtitle}</p>
            <h1 className="mt-4 max-w-4xl text-[clamp(2.75rem,8vw,5rem)] font-semibold leading-[0.98] tracking-[-0.04em]">{heroTitle}</h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-white/80 sm:mt-6 sm:text-lg sm:leading-8">{heroDescription}</p>
            <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
              <a href={hero?.buttonLink || "#shop"} className="inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 py-3 text-center text-sm font-bold text-slate-950 shadow-xl shadow-black/20 transition hover:-translate-y-0.5 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{hero?.buttonText || "Shop featured"}</a>
              <a href={hero?.secondaryButtonLink || "#categories"} className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/50 bg-black/10 px-6 py-3 text-center text-sm font-bold text-white backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{hero?.secondaryButtonText || "Explore categories"}</a>
            </div>
          </div>
        </div>
      </section>
      )}

      <section className="border-b border-[#e8dfd2] bg-white">
        <div className="mx-auto grid max-w-7xl gap-3 px-4 py-6 sm:grid-cols-3 sm:px-6 lg:gap-4 lg:px-8">
          <TrustItem title="Delivery" text={settings.freeDeliveryThreshold ? `Free delivery above ${formatMoney(settings.freeDeliveryThreshold, settings)}` : "Reliable local delivery options"} />
          <TrustItem title="Payment" text={[settings.cashOnDeliveryEnabled ? "Cash on delivery" : "", settings.onlinePaymentEnabled ? "Online payments" : ""].filter(Boolean).join(" + ") || "Flexible payment setup"} />
          <TrustItem title="Support" text={settings.storeEmail || settings.supportEmail || "Customer support ready"} />
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase text-slate-500">Catalog</p>
            <h2 className="mt-1 text-3xl font-semibold text-slate-950">Browse categories</h2>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.length ? categories.map((category) => (
            <a key={category._id} href={`/categories/${category.slug}`} className="group overflow-hidden rounded-3xl border border-[#e8dfd2] bg-white shadow-[0_16px_45px_rgba(69,48,27,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_65px_rgba(69,48,27,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
              <div className="aspect-[4/3] bg-slate-100">
                {category.image ? (
                  <Image src={category.image} alt={category.name} width={640} height={480} unoptimized className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                ) : null}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-slate-950">{category.name}</h3>
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{category.description || `Explore products from ${category.name}.`}</p>
              </div>
            </a>
          )) : <EmptyBlock text="No categories are active yet." />}
        </div>
      </section>

      <section id="shop" className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase text-slate-500">Featured</p>
              <h2 className="mt-1 text-3xl font-semibold text-slate-950">{products.length ? "Featured products" : "Products"}</h2>
            </div>
            <Link href="/products" className="hidden min-h-11 items-center rounded-full border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:bg-slate-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 sm:inline-flex">View all</Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.length ? products.map((product) => (
              <ProductCard key={product._id} product={product} currency={settings.currencySymbol || settings.currency} />
            )) : <EmptyBlock text="No active products are ready yet." />}
          </div>
        </div>
      </section>

      <section id="newsletter" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid gap-8 overflow-hidden rounded-3xl border border-slate-800 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.12),transparent_35%),#0f172a] p-6 text-white shadow-[0_28px_80px_rgba(15,23,42,0.22)] sm:p-8 lg:grid-cols-[1fr_420px] lg:items-center lg:p-10">
          <div>
            <p className="text-sm font-semibold uppercase text-white/60">Newsletter</p>
            <h2 className="mt-2 text-3xl font-semibold">{settings.storeTagline || "Store updates and offers"}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">Subscribe for updates, product announcements, and customer offers from {settings.storeName}.</p>
          </div>
          <NewsletterSignup />
        </div>
      </section>

      <StorefrontFooter />
      </>
      )}
    </main>
  );
}

function DynamicSection({ section, settings, categories, collections, products, latestProducts, featuredProducts, testimonials, heroImage }: { section: PageSection; settings: Settings; categories: Category[]; collections: Collection[]; products: Product[]; latestProducts: Product[]; featuredProducts: Product[]; testimonials: Testimonial[]; heroImage: string }) {
  if (section.type === "hero") {
    const image = section.image || section.linkedBanner?.image || heroImage;
    return (
      <section className="relative isolate overflow-hidden bg-slate-950">
        <div className="absolute inset-0">
          <Image src={image} alt={section.title || settings.storeName} fill sizes="100vw" priority unoptimized className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/20" />
        </div>
        <div className="relative mx-auto grid min-h-[540px] max-w-7xl content-end px-4 pb-12 pt-28 sm:min-h-[620px] sm:px-6 sm:pb-16 lg:min-h-[680px] lg:px-8 lg:pb-20">
          <div className="max-w-3xl text-white">
            {section.subtitle ? <p className="text-xs font-black uppercase tracking-[0.28em] text-white/75 sm:text-sm">{section.subtitle}</p> : null}
            <h1 className="mt-4 max-w-4xl text-[clamp(2.75rem,8vw,5rem)] font-semibold leading-[0.98] tracking-[-0.04em]">{section.title || settings.storeName}</h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-white/80 sm:mt-6 sm:text-lg sm:leading-8">{section.description || settings.storeDescription}</p>
            {section.buttonText && section.buttonLink ? <a href={section.buttonLink} className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 py-3 text-center text-sm font-bold text-slate-950 shadow-xl shadow-black/20 transition hover:-translate-y-0.5 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{section.buttonText}</a> : null}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "category_grid") {
    const settings = section.settings ?? {};
    const selectedDesktopColumns = settings.desktopColumns ?? "3";
    const mobileColumns = settings.mobileColumns ?? "1";
    const desktopColumns = String(Math.max(1, Math.min(Number(selectedDesktopColumns) || 3, categories.length || Number(selectedDesktopColumns) || 3)));
    const gridClass = [
      mobileColumns === "2" ? "grid-cols-2" : "grid-cols-1",
      "sm:grid-cols-2",
      desktopColumns === "2" ? "lg:grid-cols-2" : desktopColumns === "4" ? "lg:grid-cols-4" : "lg:grid-cols-3"
    ].join(" ");
    const gapClass = settings.gridGap === "compact" ? "gap-3 sm:gap-4" : settings.gridGap === "spacious" ? "gap-5 sm:gap-6" : "gap-4 sm:gap-5";
    const headingCentered = settings.headingAlign !== "left";
    const widthClass = settings.sectionWidth === "contained" ? "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" : settings.sectionWidth === "wide" ? "mx-auto max-w-[1600px] px-3 sm:px-5 lg:px-8" : "w-full px-2 sm:px-4 lg:px-6 2xl:px-8";
    return (
      <section className="w-full bg-[#f8f6f2] py-12 sm:py-16 lg:py-24">
        <SectionHeading section={section} fallback="Shop by Category" centered={headingCentered} />
        <div className={`mt-8 grid sm:mt-10 ${widthClass} ${gridClass} ${gapClass}`}>
          {categories.length ? categories.map((category) => <CollectionCard key={category._id} category={category} section={section} />) : <EmptyBlock text="No collections are active yet." />}
        </div>
      </section>
    );
  }

  if (section.type === "collection_grid") {
    const settings = section.settings ?? {};
    const selectedDesktopColumns = settings.desktopColumns ?? "3";
    const mobileColumns = settings.mobileColumns ?? "1";
    const desktopColumns = String(Math.max(1, Math.min(Number(selectedDesktopColumns) || 3, collections.length || Number(selectedDesktopColumns) || 3)));
    const gridClass = [
      mobileColumns === "2" ? "grid-cols-2" : "grid-cols-1",
      "sm:grid-cols-2",
      desktopColumns === "2" ? "lg:grid-cols-2" : desktopColumns === "4" ? "lg:grid-cols-4" : "lg:grid-cols-3"
    ].join(" ");
    const gapClass = settings.gridGap === "compact" ? "gap-3 sm:gap-4" : settings.gridGap === "spacious" ? "gap-5 sm:gap-6" : "gap-4 sm:gap-5";
    const headingCentered = settings.headingAlign !== "left";
    const widthClass = settings.sectionWidth === "contained" ? "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" : settings.sectionWidth === "wide" ? "mx-auto max-w-[1600px] px-3 sm:px-5 lg:px-8" : "w-full px-2 sm:px-4 lg:px-6 2xl:px-8";
    return (
      <section className="w-full bg-white py-12 sm:py-16 lg:py-24">
        <SectionHeading section={section} fallback="Shop by Collection" centered={headingCentered} />
        <div className={`mt-8 grid sm:mt-10 ${widthClass} ${gridClass} ${gapClass}`}>
          {collections.length ? collections.map((collection) => <ImageLinkCard key={collection._id} item={collection} href={`/collections/${collection.slug}`} section={section} label="collection" />) : <EmptyBlock text="No collections are active yet." />}
        </div>
      </section>
    );
  }

  if (section.type === "product_grid") {
    const sectionSettings = section.settings ?? {};
    const productDesktopColumns = sectionSettings.desktopColumns === "4" || sectionSettings.desktopColumns === "5" ? sectionSettings.desktopColumns : "3";
    const productsPerRow = Number(sectionSettings.productsPerRow ?? "10") || 10;
    const carouselRows = Number(sectionSettings.carouselRows ?? "2") || 2;
    const maxProducts = Math.max(1, productsPerRow * carouselRows);
    const sectionProducts = getSectionProducts(section, { products, latestProducts, featuredProducts }).slice(0, maxProducts);
    const desktopColumns = sectionSettings.desktopColumns ?? "4";
    const columnClass = desktopColumns === "3" ? "lg:grid-cols-3" : desktopColumns === "5" ? "lg:grid-cols-5" : "lg:grid-cols-4";
    const compact = sectionSettings.cardDensity === "compact";
    const isEditorial = sectionSettings.cardDensity === "editorial" || !sectionSettings.cardDensity;
    const showDescription = sectionSettings.showDescription === true;
    const animateCards = sectionSettings.animateCards !== false;
    const rowLayout = isEditorial && animateCards ? "carousel" : sectionSettings.rowLayout ?? section.layout;
    const isCarousel = rowLayout === "carousel" && sectionProducts.length > 3;
    const productCard = (product: Product, index: number) => (
      <div
        key={product._id}
        style={!isCarousel && animateCards ? { animation: "product-row-rise 620ms ease both", animationDelay: `${Math.min(index, 8) * 90}ms` } : undefined}
      >
        <ProductCard
          product={product}
          currency={settings.currencySymbol || settings.currency}
          presentation={isEditorial ? "editorial" : "catalog"}
          compact={compact}
          showDescription={showDescription}
          showCategory={!isEditorial}
          showSwatches={false}
          showQuickAdd={!isEditorial && sectionSettings.showQuickAdd !== false}
          showWishlist={sectionSettings.showWishlist !== false}
          showStock={!isEditorial && sectionSettings.showStock === true}
        />
      </div>
    );

    return (
      <section className="bg-white py-12 sm:py-16 lg:py-24">
        {animateCards ? (
          <style>{`
            @keyframes product-row-rise {
              from { opacity: 0; transform: translateY(18px); }
              to { opacity: 1; transform: translateY(0); }
            }
            @keyframes product-row-marquee {
              from { transform: translateX(0); }
              to { transform: translateX(-50%); }
            }
          `}</style>
        ) : null}
        <div className="mx-auto w-full max-w-[1700px] px-3 sm:px-5 lg:px-8 2xl:px-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading section={section} fallback="New Arrivals" centered={sectionSettings.headingAlign !== "left"} />
            {section.buttonText && section.buttonLink ? (
              <a href={section.buttonLink} className="hidden shrink-0 border-b border-slate-950 pb-1 text-xs font-black uppercase tracking-[0.22em] text-slate-950 transition hover:text-slate-500 sm:inline-flex">
                {section.buttonText}
              </a>
            ) : null}
          </div>
          {isCarousel ? (
            <ProductRowCarousel
              products={sectionProducts}
              currency={settings.currencySymbol || settings.currency}
              animationSpeed={sectionSettings.animationSpeed}
              carouselDirection={sectionSettings.carouselDirection}
              mobileColumns={sectionSettings.mobileColumns}
              desktopColumns={productDesktopColumns}
              carouselRows={sectionSettings.carouselRows}
              productsPerRow={sectionSettings.productsPerRow}
              isEditorial={isEditorial}
              compact={compact}
              showDescription={showDescription}
              showQuickAdd={sectionSettings.showQuickAdd !== false}
              showWishlist={sectionSettings.showWishlist !== false}
              showStock={sectionSettings.showStock === true}
            />
          ) : (
            <div className={`mt-9 grid gap-x-3 gap-y-8 sm:grid-cols-2 sm:gap-x-4 lg:gap-y-10 ${columnClass} 2xl:gap-x-5`}>
              {sectionProducts.length ? sectionProducts.map(productCard) : <EmptyBlock text="No active products are ready yet." />}
            </div>
          )}
          {section.buttonText && section.buttonLink ? (
            <div className="mt-10 text-center sm:hidden">
              <a href={section.buttonLink} className="inline-flex min-h-11 items-center justify-center rounded-full bg-slate-950 px-6 py-3 text-xs font-black uppercase tracking-[0.18em] text-white shadow-lg transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
                {section.buttonText}
              </a>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  if (section.type === "banner") {
    return <PromotionalBannerSection section={section} />;
  }

  if (section.type === "reviews") {
    return <TestimonialsSection section={section} testimonials={testimonials} />;
  }

  if (section.type === "newsletter") {
    return <NewsletterSection section={section} settings={settings} />;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <div className="overflow-hidden rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_18px_55px_rgba(69,48,27,0.08)] sm:p-8">
        <SectionHeading section={section} fallback={section.type === "faqs" ? "FAQs" : "Content"} />
        {section.image ? <Image src={section.image} alt={section.title} width={1200} height={675} unoptimized className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover" /> : null}
        {section.description ? <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">{section.description}</p> : null}
        {section.buttonText && section.buttonLink ? <a href={section.buttonLink} className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-slate-950 px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">{section.buttonText}</a> : null}
      </div>
    </section>
  );
}

function getSectionProducts(section: PageSection, sources: { products: Product[]; latestProducts: Product[]; featuredProducts: Product[] }) {
  if (section.linkedProducts.length) return section.linkedProducts.filter((product) => product.isActive !== false);
  if (section.dataSource === "featured_products") return sources.featuredProducts.length ? sources.featuredProducts : sources.products.filter((product) => product.isFeatured);
  if (section.dataSource === "sale_products") return sources.latestProducts.filter((product) => product.discountPrice !== null || Boolean(product.saleLabel));
  if (section.dataSource === "category_products" && section.linkedCategory) {
    const categoryId = typeof section.linkedCategory === "string" ? section.linkedCategory : section.linkedCategory._id;
    return sources.latestProducts.filter((product) => typeof product.category !== "string" && product.category?._id === categoryId);
  }
  return sources.latestProducts;
}

function SectionHeading({ section, fallback, centered = false }: { section: PageSection; fallback: string; centered?: boolean }) {
  const settings = section.settings ?? {};
  const isCollectionSection = section.type === "category_grid" || section.type === "collection_grid";
  const isProductSection = section.type === "product_grid";
  const rawTitle = section.title || fallback;
  const title = isCollectionSection && /edit$/i.test(rawTitle.trim()) ? (section.type === "collection_grid" ? "Shop by Collection" : "Shop by Category") : rawTitle;
  const showDescription = isCollectionSection || isProductSection ? settings.showDescription === true : false;

  return (
    <div className={`${centered ? "mx-auto text-center" : ""} px-4 sm:px-6 lg:px-8`}>
      {isCollectionSection ? <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-400">{section.subtitle || (section.type === "collection_grid" ? "Curated collections" : "Shop the edit")}</p> : section.subtitle ? <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-400">{section.subtitle}</p> : null}
      <h2 className={`${isCollectionSection || isProductSection ? "mt-2 font-serif text-3xl font-bold leading-tight tracking-normal text-slate-950 sm:text-4xl lg:text-[44px]" : "mt-2 text-2xl font-semibold tracking-normal text-slate-950 sm:text-3xl lg:text-4xl"}`}>
        {title}
      </h2>
      {isCollectionSection || isProductSection ? <div className={`mt-4 h-px w-16 bg-slate-950/20 ${centered ? "mx-auto" : ""}`} /> : null}
      {section.description && showDescription ? <p className={`mt-4 text-sm leading-7 text-slate-500 sm:text-[15px] ${centered ? "mx-auto max-w-xl" : "max-w-xl"}`}>{section.description}</p> : null}
    </div>
  );
}

function CollectionCard({ category, section }: { category: Category; section: PageSection }) {
  return <ImageLinkCard item={category} href={`/categories/${category.slug}`} section={section} label="category" />;
}

function ImageLinkCard({ item, href, section, label }: { item: Pick<Category, "_id" | "name" | "slug" | "description" | "image"> | Pick<Collection, "_id" | "name" | "slug" | "description" | "image">; href: string; section: PageSection; label: "category" | "collection" }) {
  const settings = section.settings ?? {};
  const titleMode = settings.titleDisplayMode ?? "hidden";
  const showTitle = titleMode !== "hidden";
  const hoverTitle = titleMode === "hover";
  const showButton = settings.showButton !== false;
  const cardStyle = settings.cardStyle ?? "editorial";
  const buttonText = section.buttonText || "Shop Now";
  const aspectClass = settings.aspectRatio === "3/4" ? "aspect-[3/4]" : settings.aspectRatio === "1/1" ? "aspect-square" : settings.aspectRatio === "4/3" ? "aspect-[4/3]" : "aspect-[4/5]";
  const radiusClass = settings.borderRadius === "small" ? "rounded-md" : settings.borderRadius === "large" ? "rounded-2xl" : "rounded-xl";
  const objectPosition = settings.imageFocalPoint === "top" ? "center top" : settings.imageFocalPoint === "bottom" ? "center bottom" : settings.imageFocalPoint === "left" ? "left center" : settings.imageFocalPoint === "right" ? "right center" : "center center";
  const overlayClass = settings.overlayStrength === "dark" ? "from-black/85 via-black/25" : settings.overlayStrength === "light" ? "from-black/45 via-black/5" : "from-black/68 via-black/12";
  const effectiveShowTitle = cardStyle === "boutique" || showTitle;
  const isMinimal = cardStyle === "minimal";
  const isEditorial = cardStyle === "editorial";

  return (
    <a
      href={href}
      aria-label={`Shop ${item.name} ${label}`}
      className="group block outline-none"
    >
      <div className={`relative overflow-hidden ${radiusClass} bg-slate-100 shadow-[0_1px_0_rgba(15,23,42,0.05)] ring-1 ring-slate-200/70 transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_30px_75px_rgba(15,23,42,0.20)] group-hover:ring-slate-300 group-focus-visible:-translate-y-1 group-focus-visible:shadow-[0_30px_75px_rgba(15,23,42,0.20)] group-focus-visible:ring-2 group-focus-visible:ring-slate-950 motion-reduce:transition-none`}>
        <div className={`relative ${aspectClass} overflow-hidden bg-slate-100`}>
          <div
            role="img"
            aria-label={item.description || `${item.name} ${label}`}
            className={`h-full w-full bg-slate-200 bg-cover bg-center transition duration-700 motion-reduce:transition-none group-hover:scale-[1.055] group-focus-visible:scale-[1.055] ${settings.imageFit === "contain" ? "bg-contain bg-no-repeat" : ""}`}
            style={{
              backgroundImage: item.image ? `url(${item.image})` : undefined,
              backgroundPosition: objectPosition
            }}
          />
          <div className={`pointer-events-none absolute inset-0 bg-gradient-to-b from-black/0 via-black/0 ${isMinimal ? "to-black/12" : "to-black/28"} transition duration-500 group-hover:to-black/45 group-focus-visible:to-black/45`} />
          <div className={`pointer-events-none absolute inset-x-0 bottom-0 h-[78%] bg-gradient-to-t ${isMinimal ? "from-black/38 via-black/5" : overlayClass} to-transparent transition duration-500 group-hover:from-black/90 group-focus-visible:from-black/90`} />
          <div className="absolute inset-x-0 bottom-0 flex translate-y-0 flex-col items-center gap-3 px-4 pb-5 text-center text-white sm:translate-y-5 sm:opacity-90 sm:transition sm:duration-500 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100 lg:pb-8">
            {effectiveShowTitle ? <h3 className={`max-w-[90%] truncate text-base font-black uppercase tracking-[0.16em] drop-shadow sm:text-lg ${hoverTitle && cardStyle !== "boutique" ? "sm:opacity-0 sm:transition sm:duration-500 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100" : ""}`}>{item.name}</h3> : null}
            {showButton ? <span className={`max-w-[88%] truncate rounded-none border px-5 py-2.5 text-[11px] font-black uppercase tracking-[0.2em] shadow-[0_14px_32px_rgba(15,23,42,0.22)] transition duration-300 group-hover:-translate-y-0.5 group-hover:px-7 group-active:scale-95 sm:px-6 ${isMinimal ? "border-white/80 bg-transparent text-white group-hover:bg-white group-hover:text-slate-950" : "border-white bg-white text-slate-950 group-hover:bg-transparent group-hover:text-white"}`}>{buttonText}</span> : null}
          </div>
          {isEditorial ? <span className="absolute inset-x-5 bottom-2 h-px bg-white/50" /> : null}
        </div>
      </div>
    </a>
  );
}

function TestimonialsSection({ section, testimonials }: { section: PageSection; testimonials: Testimonial[] }) {
  if (!testimonials.length) return null;

  const settings = section.settings ?? {};
  const layout = settings.testimonialLayout ?? "editorial";
  const compact = layout === "compact";
  const configuredLimit = typeof settings.testimonialLimit === "number" ? settings.testimonialLimit : compact ? 4 : 6;
  const visibleTestimonials = testimonials.slice(0, Math.max(1, Math.min(8, configuredLimit)));
  const marqueeItems = visibleTestimonials.length > 2 ? visibleTestimonials : [...visibleTestimonials, ...visibleTestimonials];

  return (
    <section className="bg-white px-3 py-12 sm:px-4 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-[1500px] overflow-hidden rounded-3xl border border-[#eadfce] bg-[#f7efe4] px-4 py-8 shadow-[0_22px_65px_rgba(69,48,27,0.09)] sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div className="text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.36em] text-[#806f5f]">Verified Style Notes</p>
          <h2 className="mt-3 font-serif text-3xl font-black leading-tight text-[#17120f] sm:text-4xl">
            Loved in Real Life
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-[#6f6257]">
            Honest customer feedback from shoppers who styled, wore, and came back for more.
          </p>
        </div>

        <div className="mt-8 space-y-4 sm:mt-10 sm:space-y-5">
          {[0, 1].map((row) => (
            <div key={row} className="testimonial-rail overflow-hidden">
              <div className={`flex w-max gap-4 testimonial-marquee-slow ${row === 0 ? "testimonial-marquee-reverse" : ""} ${row === 1 ? "testimonial-row-offset" : ""}`}>
                {[...marqueeItems, ...marqueeItems].map((testimonial, index) => (
                  <TestimonialCard key={`${testimonial._id}-${row}-${index}`} testimonial={testimonial} compact={compact} marquee />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function NewsletterSection({ section, settings }: { section: PageSection; settings: Settings }) {
  const sectionSettings = section.settings ?? {};
  const layout = sectionSettings.newsletterLayout ?? "editorial";
  const tone = sectionSettings.newsletterTone ?? "dark";
  const title = !section.title || section.title === "Join the style list" || section.title === "Join the Style List" ? "The Style Edit, Delivered." : section.title;
  const description = section.description || `New arrivals and private offers from ${settings.storeName}, sent with care.`;
  const privacy = sectionSettings.privacyText || "No spam. Just curated fashion notes and store offers.";
  const placeholder = sectionSettings.emailPlaceholder || "Enter your email address";
  const buttonText = sectionSettings.submitButtonText || section.buttonText || "Subscribe";
  const isLight = tone === "light" || tone === "soft";

  if (layout === "minimal") {
    return (
      <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-4xl rounded-3xl border border-[#e4d8c7] bg-[#f7efe4] px-5 py-7 text-center text-[#17120f] shadow-[0_20px_60px_rgba(69,48,27,0.08)] sm:px-8 sm:py-9">
          <h2 className="newsletter-title mx-auto max-w-2xl text-3xl leading-tight sm:text-4xl">{title}</h2>
          <p className="newsletter-copy mx-auto mt-2 max-w-lg text-sm leading-6 text-[#6f6257]">{description}</p>
          <div className="mx-auto mt-5 max-w-xl">
            <NewsletterSignup placeholder={placeholder} buttonText={buttonText} source="website_footer" tags={["storefront", "home-newsletter"]} tone="dark" />
            <p className="mt-2 text-xs font-semibold text-[#806f5f]">{privacy}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className={`mx-auto max-w-4xl rounded-3xl border border-[#e4d8c7] px-5 py-7 text-center shadow-[0_20px_60px_rgba(69,48,27,0.1)] sm:px-8 sm:py-9 ${isLight ? "bg-[#f7efe4] text-[#17120f]" : "bg-[#17120f] text-white"}`}>
        <h2 className="newsletter-title mx-auto max-w-2xl text-3xl leading-tight sm:text-4xl">{title}</h2>
        <p className={`newsletter-copy mx-auto mt-2 max-w-lg text-sm leading-6 ${isLight ? "text-[#6f6257]" : "text-white/70"}`}>{description}</p>
        <div className="mx-auto mt-5 max-w-xl">
          <NewsletterSignup placeholder={placeholder} buttonText={buttonText} source="website_footer" tags={["storefront", "home-newsletter"]} tone={isLight ? "dark" : "light"} />
          <p className={`mt-2 text-xs font-semibold ${isLight ? "text-[#806f5f]" : "text-white/58"}`}>{privacy}</p>
        </div>
      </div>
    </section>
  );
}

function TestimonialCard({
  testimonial,
  compact = false,
  marquee = false
}: {
  testimonial: Testimonial;
  compact?: boolean;
  marquee?: boolean;
}) {
  const rating = Math.max(1, Math.min(5, Math.round(testimonial.rating || 5)));
  const customerName = testimonial.customerName?.trim() || "Verified customer";
  const quote = testimonial.comment?.trim() || testimonial.title?.trim() || "A happy customer shared positive feedback.";

  return (
    <article className={`rounded-[16px] border border-[#e4d8c7] bg-white/95 px-5 py-5 text-[#15110d] shadow-[0_14px_36px_rgba(69,48,27,0.08)] ${marquee ? "w-[300px] sm:w-[360px] lg:w-[390px]" : ""} sm:px-6 sm:py-6`}>
      <div className={compact ? "space-y-4" : "space-y-5"}>
        <div className="flex gap-0.5 text-[13px] leading-none" aria-label={`${rating} out of 5 stars`}>
          {Array.from({ length: 5 }, (_, index) => (
            <span key={index} className={index < rating ? "text-[#f59e0b]" : "text-slate-200"}>&#9733;</span>
          ))}
        </div>

        <blockquote className="min-h-[92px] font-serif text-[15px] font-medium leading-7 text-[#17120f]">
          &quot;{quote}&quot;
        </blockquote>

        <p className="text-sm font-black text-[#17120f]">{customerName}</p>
      </div>
    </article>
  );
}
function PromotionalBannerSection({ section }: { section: PageSection }) {
  const settings = section.settings ?? {};
  const layout = settings.bannerLayout ?? "overlay";
  const image = section.image || section.linkedBanner?.image || "";
  const mobileImage = settings.mobileImage || section.linkedBanner?.mobileImage || image;
  const headline = settings.headline || section.linkedBanner?.title || section.title;
  const eyebrow = section.subtitle || section.linkedBanner?.subtitle || "";
  const description = section.description || section.linkedBanner?.description || "";
  const primaryText = section.buttonText || section.linkedBanner?.buttonText || "";
  const primaryLink = section.buttonLink || section.linkedBanner?.buttonLink || "";
  const secondaryText = settings.secondaryButtonText || section.linkedBanner?.secondaryButtonText || "";
  const secondaryLink = settings.secondaryButtonLink || section.linkedBanner?.secondaryButtonLink || "";
  const isImageOnly = settings.preset === "image_only";
  const widthClass = settings.sectionWidth === "contained" ? "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" : settings.sectionWidth === "wide" ? "mx-auto max-w-[1600px] px-3 sm:px-5 lg:px-8" : "w-full px-0";
  const heightClass = settings.bannerHeight === "compact" ? "min-h-[230px] sm:min-h-[280px]" : settings.bannerHeight === "tall" ? "min-h-[430px] sm:min-h-[540px]" : "min-h-[330px] sm:min-h-[430px]";
  const objectPosition = settings.imageFocalPoint === "top" ? "center top" : settings.imageFocalPoint === "bottom" ? "center bottom" : settings.imageFocalPoint === "left" ? "left center" : settings.imageFocalPoint === "right" ? "right center" : "center center";
  const overlayClass = settings.overlayStrength === "dark" ? "bg-black/58" : settings.overlayStrength === "medium" ? "bg-black/38" : settings.overlayStrength === "light" ? "bg-black/18" : "";
  const textColor = settings.textColorMode === "dark" ? "text-slate-950" : "text-white";
  const textAlign = settings.textPosition === "center" || layout === "centered" ? "items-center text-center" : settings.textPosition === "right" ? "items-end text-right" : "items-start text-left";
  const target = settings.openInNewTab ? "_blank" : undefined;
  const rel = settings.openInNewTab ? "noreferrer" : undefined;

  if (!image && layout !== "minimal") return null;

  if (layout === "split") {
    return (
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className={widthClass}>
          <div className="grid overflow-hidden bg-[#f6f1ea] lg:grid-cols-2">
            <div className="flex min-h-[320px] items-center p-6 sm:p-10 lg:p-14">
              <div className="max-w-xl">
                {eyebrow ? <p className="text-xs font-black uppercase tracking-[0.28em] text-slate-500">{eyebrow}</p> : null}
                <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-slate-950 sm:text-4xl lg:text-5xl">{headline}</h2>
                {description ? <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">{description}</p> : null}
                <BannerActions primaryText={primaryText} primaryLink={primaryLink} secondaryText={secondaryText} secondaryLink={secondaryLink} target={target} rel={rel} mode="dark" style={settings.buttonStyle} />
              </div>
            </div>
            <div className="relative min-h-[320px] bg-slate-200">
              {mobileImage ? <Image src={mobileImage} alt={settings.imageAlt || headline || "Promotional banner"} fill sizes="100vw" unoptimized className="object-cover md:hidden" style={{ objectPosition }} /> : null}
              <Image src={image} alt={settings.imageAlt || headline || "Promotional banner"} fill sizes="(min-width: 1024px) 50vw, 100vw" unoptimized className={`object-cover ${mobileImage ? "hidden md:block" : ""}`} style={{ objectPosition }} />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white py-10 sm:py-14 lg:py-16">
      <div className={widthClass}>
        <div className={`relative overflow-hidden bg-slate-200 ${heightClass}`}>
          {image ? (
            <>
              {mobileImage ? <Image src={mobileImage} alt={settings.imageAlt || headline || "Promotional banner"} fill sizes="100vw" unoptimized className="object-cover md:hidden" style={{ objectPosition }} /> : null}
              <Image src={image} alt={settings.imageAlt || headline || "Promotional banner"} fill sizes="100vw" unoptimized className={`object-cover ${mobileImage ? "hidden md:block" : ""}`} style={{ objectPosition }} />
            </>
          ) : (
            <div className="absolute inset-0 bg-[#f6f1ea]" />
          )}
          {overlayClass ? <div className={`absolute inset-0 ${overlayClass}`} /> : null}
          {!isImageOnly ? (
            <div className={`absolute inset-0 flex justify-center p-6 sm:p-10 lg:p-16 ${textAlign} ${textColor}`}>
              <div className="max-w-2xl">
                {eyebrow ? <p className="text-xs font-black uppercase tracking-[0.28em] opacity-80">{eyebrow}</p> : null}
                <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-5xl lg:text-6xl">{headline}</h2>
                {description ? <p className="mt-4 max-w-xl text-sm leading-7 opacity-85 sm:text-base">{description}</p> : null}
                <BannerActions primaryText={primaryText} primaryLink={primaryLink} secondaryText={secondaryText} secondaryLink={secondaryLink} target={target} rel={rel} mode={settings.textColorMode ?? "light"} style={settings.buttonStyle} />
              </div>
            </div>
          ) : primaryLink ? (
            <a href={primaryLink} target={target} rel={rel} aria-label={headline || "Open promotional banner"} className="absolute inset-0" />
          ) : null}
        </div>
      </div>
    </section>
  );
}

function BannerActions({
  primaryText,
  primaryLink,
  secondaryText,
  secondaryLink,
  target,
  rel,
  mode,
  style = "solid"
}: {
  primaryText: string;
  primaryLink: string;
  secondaryText: string;
  secondaryLink: string;
  target?: string;
  rel?: string;
  mode: "light" | "dark";
  style?: "solid" | "outline" | "minimal";
}) {
  if (!primaryText && !secondaryText) return null;
  const isLight = mode === "light";
  const solidClass = isLight ? "bg-white text-slate-950 hover:bg-white/90" : "bg-slate-950 text-white hover:bg-slate-800";
  const outlineClass = isLight ? "border border-white text-white hover:bg-white hover:text-slate-950" : "border border-slate-950 text-slate-950 hover:bg-slate-950 hover:text-white";
  const primaryClass = style === "outline" ? outlineClass : style === "minimal" ? "border-b border-current pb-1 text-xs font-black uppercase tracking-[0.22em]" : `rounded-full px-6 py-3 text-xs font-black uppercase tracking-[0.18em] ${solidClass}`;

  return (
    <div className="mt-7 grid gap-3 sm:flex sm:flex-wrap">
      {primaryText && primaryLink ? <a href={primaryLink} target={target} rel={rel} className={primaryClass}>{primaryText}</a> : null}
      {secondaryText && secondaryLink ? <a href={secondaryLink} target={target} rel={rel} className={outlineClass + " rounded-full px-6 py-3 text-xs font-black uppercase tracking-[0.18em]"}>{secondaryText}</a> : null}
    </div>
  );
}

function TrustItem({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-[#e8dfd2] bg-[#fbfaf8] px-4 py-4 shadow-sm">
      <p className="text-sm font-semibold text-slate-950">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{text}</p>
    </div>
  );
}

function EmptyBlock({ text }: { text: string }) {
  return <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm font-medium text-slate-500 shadow-sm sm:col-span-2 lg:col-span-4">{text}</div>;
}
