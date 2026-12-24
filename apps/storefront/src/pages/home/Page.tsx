import { responsiveImage } from "@shoppilot/shared";
import { PromoBanner, type HeroLinkRenderProps } from "@shoppilot/shared/react";
import type { CSSProperties, ReactNode } from "react";
import { Link, useLoaderData } from "react-router-dom";
import { HeroSection } from "../../components/HeroSection";
import { NewsletterSignup } from "../../components/NewsletterSignup";
import { ProductCard } from "../../components/ProductCard";
import { ProductRowCarousel } from "../../components/ProductRowCarousel";
import { paymentOptions, type Category, type Collection, type Product } from "../../lib/storefront";
import { fallbackHeroImage, fallbackSettings, type HomeLoaderData, type PageSection, type Settings, type Testimonial } from "./loader";

export { homeLoader } from "./loader";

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

export default function HomePage() {
  const { settingsResponse, bannersData, categoriesData, collectionsData, productsData, featuredData, sectionsData, heroData, testimonialsData } = useLoaderData() as HomeLoaderData;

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
    <div className="overflow-x-hidden bg-[#f8f6f2] text-slate-950">
      {displaySections.length ? (
        <>
          <HeroSection hero={cmsHero} />
          {displaySections.map((section) => (
            <DynamicSection key={section._id} section={section} settings={settings} categories={categories} collections={collections} products={products} latestProducts={latestProducts} featuredProducts={featuredProducts} testimonials={testimonials} heroImage={heroImage} />
          ))}
          <ServiceStrip settings={settings} />
        </>
      ) : (
        <>

      {cmsHero ? (
        <HeroSection hero={cmsHero} />
      ) : (
      <section className="relative isolate overflow-hidden bg-slate-950">
        <div className="absolute inset-0">
          <img src={heroImage} alt={heroTitle} className="absolute inset-0 h-full w-full object-cover" />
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
          <TrustItem title="Payment" text={paymentOptions(settings).map((method) => method.label).join(" + ") || "Flexible payment setup"} />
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
                  <img src={category.image} alt={category.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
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
            <Link to="/products" className="hidden min-h-11 items-center rounded-full border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-brand hover:bg-brand hover:text-on-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 sm:inline-flex">View all</Link>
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

      </>
      )}
    </div>
  );
}

function DynamicSection({ section, settings, categories, collections, products, latestProducts, featuredProducts, testimonials, heroImage }: { section: PageSection; settings: Settings; categories: Category[]; collections: Collection[]; products: Product[]; latestProducts: Product[]; featuredProducts: Product[]; testimonials: Testimonial[]; heroImage: string }) {
  if (section.type === "hero") {
    const image = section.image || section.linkedBanner?.image || heroImage;
    return (
      <section className="relative isolate overflow-hidden bg-slate-950">
        <div className="absolute inset-0">
          <img src={image} alt={section.title || settings.storeName} className="absolute inset-0 h-full w-full object-cover" />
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
      <section className="bg-white py-9 sm:py-16 lg:py-24">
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
              <SmartLink href={section.buttonLink} className="hidden shrink-0 border-b border-slate-950 pb-1 text-xs font-black uppercase tracking-[0.22em] text-slate-950 transition hover:text-slate-500 sm:inline-flex">
                {section.buttonText}
              </SmartLink>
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
              <SmartLink href={section.buttonLink} className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-6 py-3 text-xs font-black uppercase tracking-[0.18em] text-on-brand shadow-lg transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
                {section.buttonText}
              </SmartLink>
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
        {section.image ? <img src={section.image} alt={section.title} loading="lazy" decoding="async" className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover" /> : null}
        {section.description ? <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">{section.description}</p> : null}
        {section.buttonText && section.buttonLink ? <SmartLink href={section.buttonLink} className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-6 py-3 text-sm font-bold text-on-brand transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">{section.buttonText}</SmartLink> : null}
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
    <Link
      to={href}
      aria-label={`Shop ${item.name} ${label}`}
      className="group block outline-none"
    >
      <div className={`relative overflow-hidden ${radiusClass} bg-slate-100 group-focus-visible:ring-2 group-focus-visible:ring-slate-950`}>
        <div className={`relative ${aspectClass} overflow-hidden bg-slate-100`}>
          {item.image ? (
            <img
              {...responsiveImage(item.image, [480, 640, 800, 1000], 800)}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              alt=""
              loading="lazy"
              decoding="async"
              className={`h-full w-full bg-slate-200 transition duration-700 motion-reduce:transition-none group-hover:scale-[1.055] group-focus-visible:scale-[1.055] ${settings.imageFit === "contain" ? "object-contain" : "object-cover"}`}
              style={{ objectPosition }}
            />
          ) : (
            <div className="h-full w-full bg-slate-200" aria-hidden="true" />
          )}
          <div className={`pointer-events-none absolute inset-0 bg-gradient-to-b from-black/0 via-black/0 ${isMinimal ? "to-black/12" : "to-black/28"} transition duration-500 group-hover:to-black/45 group-focus-visible:to-black/45`} />
          <div className={`pointer-events-none absolute inset-x-0 bottom-0 h-[78%] bg-gradient-to-t ${isMinimal ? "from-black/38 via-black/5" : overlayClass} to-transparent transition duration-500 group-hover:from-black/90 group-focus-visible:from-black/90`} />
          <div className="absolute inset-x-0 bottom-0 flex translate-y-0 flex-col items-center gap-3 px-4 pb-5 text-center text-white sm:translate-y-5 sm:opacity-90 sm:transition sm:duration-500 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100 lg:pb-8">
            {effectiveShowTitle ? <h3 className={`max-w-[90%] truncate text-base font-black uppercase tracking-[0.16em] drop-shadow sm:text-lg ${hoverTitle && cardStyle !== "boutique" ? "sm:opacity-0 sm:transition sm:duration-500 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100" : ""}`}>{item.name}</h3> : null}
            {showButton ? <span className={`max-w-[88%] truncate rounded-none border px-5 py-2.5 text-[11px] font-black uppercase tracking-[0.2em] shadow-[0_14px_32px_rgba(15,23,42,0.22)] transition duration-300 group-hover:-translate-y-0.5 group-hover:px-7 group-active:scale-95 sm:px-6 ${isMinimal ? "border-white/80 bg-transparent text-white group-hover:bg-white group-hover:text-slate-950" : "border-white bg-white text-slate-950 group-hover:bg-transparent group-hover:text-white"}`}>{buttonText}</span> : null}
          </div>
          {isEditorial ? <span className="absolute inset-x-5 bottom-2 h-px bg-white/50" /> : null}
        </div>
      </div>
    </Link>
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
  const motion = settings.testimonialMotion ?? "showcase";
  const tone = settings.testimonialTone ?? "warm";
  const speed = settings.testimonialSpeed ?? "normal";
  const left = settings.headingAlign === "left";
  const dark = tone === "dark";
  const frameClass = dark
    ? "bg-[#17120f] text-white"
    : tone === "light"
      ? "bg-white text-[#17120f]"
      : "bg-[#f7efe4] text-[#17120f]";
  // "Normal" keeps the pace the section always had (46s per lap); slow and fast are a third either side.
  const lapSeconds = speed === "slow" ? 62 : speed === "fast" ? 30 : 46;
  const rows = motion === "marquee" ? [0] : [0, 1];
  const moving = motion === "showcase" || motion === "marquee";

  return (
    <section className={`overflow-hidden px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20 ${frameClass}`}>
      <div className="mx-auto max-w-[1500px]">
        <div className={left ? "text-left" : "text-center"}>
          <p className={`text-[11px] font-black uppercase tracking-[0.36em] ${dark ? "text-white/60" : "text-[#806f5f]"}`}>{section.subtitle?.trim() || "Verified Style Notes"}</p>
          <h2 className={`mt-3 font-serif text-3xl font-bold leading-tight sm:text-4xl ${dark ? "text-white" : "text-[#17120f]"}`}>
            {section.title?.trim() || "Loved in Real Life"}
          </h2>
          {settings.showDescription !== false ? (
            <p className={`mt-4 max-w-2xl text-sm leading-6 ${left ? "" : "mx-auto"} ${dark ? "text-white/70" : "text-[#6f6257]"}`}>
              {section.description?.trim() || "Honest customer feedback from shoppers who styled, wore, and came back for more."}
            </p>
          ) : null}
        </div>

        {moving ? (
          <div className="mt-8 space-y-4 sm:mt-10 sm:space-y-5">
            {rows.map((row) => (
              <div key={row} className="testimonial-rail overflow-hidden">
                <div className={`flex w-max gap-4 testimonial-marquee ${row === 1 ? "testimonial-marquee-reverse testimonial-row-offset" : ""}`} style={{ "--testimonial-duration": `${lapSeconds}s` } as CSSProperties}>
                  {[...marqueeItems, ...marqueeItems].map((testimonial, index) => (
                    <TestimonialCard key={`${testimonial._id}-${row}-${index}`} testimonial={testimonial} compact={compact} marquee />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:mt-10 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
            {visibleTestimonials.map((testimonial, index) => (
              <div key={testimonial._id} className={`w-[84%] shrink-0 snap-center sm:w-auto sm:shrink [&>article]:h-full ${motion === "float" ? "testimonial-card-in" : ""}`} style={motion === "float" ? { animationDelay: `${index * 90}ms` } : undefined}>
                <TestimonialCard testimonial={testimonial} compact={compact} />
              </div>
            ))}
          </div>
        )}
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

  const eyebrow = section.subtitle?.trim() || "";
  const incentive = sectionSettings.showIncentive !== false ? sectionSettings.incentiveText?.trim() || "" : "";
  const minimal = layout === "minimal";
  const split = layout === "split";
  const light = minimal || isLight;
  const align = split ? "text-center md:text-left" : "text-center";

  const copy = (
    <div className={align}>
      {eyebrow ? <p className={`text-[11px] font-black uppercase tracking-[0.3em] ${light ? "text-[#806f5f]" : "text-white/60"}`}>{eyebrow}</p> : null}
      <h2 className={`newsletter-title ${eyebrow ? "mt-2" : ""} ${split ? "md:mx-0" : ""} mx-auto max-w-2xl text-3xl leading-tight sm:text-4xl`}>{title}</h2>
      <p className={`newsletter-copy mt-2 max-w-lg text-sm leading-6 ${split ? "mx-auto md:mx-0" : "mx-auto"} ${light ? "text-[#6f6257]" : "text-white/70"}`}>{description}</p>
      {incentive ? (
        <span className={`mt-4 inline-flex rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ${light ? "border-[#17120f]/20 text-[#17120f]" : "border-white/30 text-white"}`}>{incentive}</span>
      ) : null}
    </div>
  );
  const form = (
    <div className={split ? "w-full max-w-xl md:mx-0" : "mx-auto mt-5 max-w-xl"}>
      <NewsletterSignup placeholder={placeholder} buttonText={buttonText} source="website_footer" tags={["storefront", "home-newsletter"]} tone={light ? "dark" : "light"} />
      <p className={`mt-2 text-xs font-semibold ${light ? "text-[#806f5f]" : "text-white/58"}`}>{privacy}</p>
    </div>
  );

  return (
    <section className={`px-4 py-12 sm:px-6 sm:py-16 lg:px-8 ${light ? "bg-[#f7efe4] text-[#17120f]" : "bg-[#17120f] text-white"}`} aria-label={title}>
      <div className={`mx-auto ${split ? "max-w-6xl md:grid md:grid-cols-2 md:items-center md:gap-10" : "max-w-3xl"}`}>
        {copy}
        {split ? <div className="mt-6 md:mt-0">{form}</div> : form}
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
    <article className={`rounded-md border border-slate-200 bg-white px-5 py-5 text-[#15110d] ${marquee ? "w-[300px] sm:w-[360px] lg:w-[390px]" : ""} sm:px-6 sm:py-6`}>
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
  const image = section.image || section.linkedBanner?.image || "";

  return (
    <PromoBanner
      layout={settings.bannerLayout}
      imageOnly={settings.preset === "image_only"}
      sectionWidth={settings.sectionWidth}
      height={settings.bannerHeight}
      textPosition={settings.textPosition}
      overlay={settings.overlayStrength}
      textColor={settings.textColorMode}
      buttonStyle={settings.buttonStyle}
      focalPoint={settings.imageFocalPoint}
      newTab={Boolean(settings.openInNewTab)}
      image={image}
      mobileImage={settings.mobileImage || section.linkedBanner?.mobileImage || ""}
      imageAlt={settings.imageAlt}
      eyebrow={section.subtitle || section.linkedBanner?.subtitle || ""}
      headline={settings.headline || section.linkedBanner?.title || section.title}
      description={section.description || section.linkedBanner?.description || ""}
      primaryText={section.buttonText || section.linkedBanner?.buttonText || ""}
      primaryLink={section.buttonLink || section.linkedBanner?.buttonLink || ""}
      secondaryText={settings.secondaryButtonText || section.linkedBanner?.secondaryButtonText || ""}
      secondaryLink={settings.secondaryButtonLink || section.linkedBanner?.secondaryButtonLink || ""}
      renderLink={renderPromoLink}
      scopeKey={section._id || "promo"}
    />
  );
}

/** A link that stays inside the app (no page reload) when it points at this site. */
function SmartLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return href.startsWith("/") && !href.startsWith("//") ? (
    <Link to={href} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className}>
      {children}
    </a>
  );
}

/** Internal links go through the router so they don't reload the page. */
const renderPromoLink = ({ href, children, ...rest }: HeroLinkRenderProps) =>
  href.startsWith("/") && !href.startsWith("//") ? (
    <Link to={href} {...rest}>
      {children}
    </Link>
  ) : (
    <a href={href} {...rest}>
      {children}
    </a>
  );

function ServiceStrip({ settings }: { settings: Settings }) {
  const payments = paymentOptions(settings).map((method) => method.label).join(" or ");
  const email = settings.supportEmail || settings.storeEmail;
  const items = [
    settings.freeDeliveryThreshold ? { title: "Free delivery", text: `On orders over ${formatMoney(settings.freeDeliveryThreshold, settings)}`, icon: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" } : null,
    payments ? { title: "Easy payment", text: payments, icon: "M3 6h18v12H3zM3 10h18M7 15h3" } : null,
    email ? { title: "Here to help", text: email, icon: "M4 6h16v12H4zM4 7l8 6 8-6" } : null
  ].filter((item) => item !== null);

  if (!items.length) return null;

  return (
    <section aria-label="Delivery, payment and support" className="border-t border-slate-200 bg-white">
      <ul className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 text-center sm:grid-flow-col sm:auto-cols-fr sm:px-6 lg:px-10">
        {items.map((item) => (
          <li key={item.title}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto h-7 w-7 text-slate-950" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={item.icon} /></svg>
            <p className="mt-3 text-sm font-bold uppercase tracking-[0.1em] text-slate-950">{item.title}</p>
            <p className="mt-1 break-words text-sm text-slate-500">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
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
