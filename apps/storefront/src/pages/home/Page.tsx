import { responsiveImage, standardHomeSections } from "@shoppilot/shared";
import { PromoBanner } from "@shoppilot/shared/react";
import type { CSSProperties, ReactNode } from "react";
import { Link, useLoaderData } from "react-router-dom";
import { HeroSection, hasMainHeading } from "../../components/HeroSection";
import { NewsletterSignup } from "../../components/NewsletterSignup";
import { ProductCard } from "../../components/ProductCard";
import { ProductRowCarousel } from "../../components/ProductRowCarousel";
import { cardPhoto, WidePhoto } from "../../components/StorePhoto";
import { paymentOptions, shopEmail, type Category, type Collection, type Product } from "../../lib/storefront";
import { fallbackSettings, type HomeLoaderData, type PageSection, type Settings, type Testimonial } from "./loader";
import { standardSections } from "./standardSections";
import { ProductTabs } from "../../components/home/ProductTabs";
import { ShopLook } from "../../components/home/ShopLook";
import { ShopVideos } from "../../components/home/ShopVideos";
import { renderRouterLink } from "../../components/renderRouterLink";

const formatMoney = (value: number, settings: Settings) => `${settings.currencySymbol || settings.currency} ${new Intl.NumberFormat("en-PK").format(value)}`;

export default function HomePage() {
  const { settingsResponse, categoriesData, collectionsData, productsData, featuredData, sectionsData, heroData, testimonialsData } = useLoaderData() as HomeLoaderData;

  const settings = { ...fallbackSettings, ...settingsResponse.settings };
  const latestProducts = productsData.items;
  const featuredProducts = featuredData.items;
  const products = featuredProducts.length ? featuredProducts : latestProducts;
  const categories = categoriesData.items.filter((category) => category.isActive !== false);
  const collections = collectionsData.collections.filter((collection) => collection.isActive !== false);
  const testimonials = testimonialsData.reviews;
  // The hero has its own builder and its own answer from the API.
  const savedSections = sectionsData.sections.filter((section) => section.type !== "hero");
  const automaticSections = standardHomeSections({
    savedTypes: sectionsData.savedTypes ?? savedSections.map((section) => section.type),
    categoriesWithPhoto: categories.filter((category) => category.image).length,
    products: latestProducts.length,
    reviews: testimonials.length
  }).map((type) => standardSections[type]);
  const sections = [...savedSections, ...automaticSections].sort((left, right) => left.sortOrder - right.sortOrder);

  return (
    <div className="overflow-x-hidden bg-[#f8f6f2] text-slate-950">
      {hasMainHeading(heroData.hero) ? null : <h1 className="sr-only">{settings.storeName}</h1>}
      <HeroSection hero={heroData.hero} />
      {sections.map((section) => (
        <DynamicSection key={section._id} section={section} settings={settings} categories={categories} collections={collections} products={products} latestProducts={latestProducts} featuredProducts={featuredProducts} testimonials={testimonials} />
      ))}
      <ServiceStrip settings={settings} />
    </div>
  );
}

const shopBlocks = {
  shop_look: [ShopLook, "Shop the Look"],
  product_tabs: [ProductTabs, "Find Your Style"],
  shop_videos: [ShopVideos, "Watch & Shop"]
} as const;

function DynamicSection({ section, settings, categories, collections, products, latestProducts, featuredProducts, testimonials }: { section: PageSection; settings: Settings; categories: Category[]; collections: Collection[]; products: Product[]; latestProducts: Product[]; featuredProducts: Product[]; testimonials: Testimonial[] }) {
  if (section.type === "category_grid") {
    // Shoppers should not read about what the store has not added yet.
    if (!categories.length) return null;
    const settings = section.settings ?? {};
    const selectedDesktopColumns = settings.desktopColumns ?? "3";
    const mobileColumns = settings.mobileColumns ?? "2";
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
          {categories.map((category) => <CollectionCard key={category._id} category={category} section={section} />)}
        </div>
      </section>
    );
  }

  if (section.type === "collection_grid") {
    if (!collections.length) return null;
    const settings = section.settings ?? {};
    const selectedDesktopColumns = settings.desktopColumns ?? "3";
    const mobileColumns = settings.mobileColumns ?? "2";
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
          {collections.map((collection) => <ImageLinkCard key={collection._id} item={collection} href={`/collections/${collection.slug}`} section={section} label="collection" />)}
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
    if (!sectionProducts.length) return null;
    const desktopColumns = sectionSettings.desktopColumns ?? "4";
    const columnClass = desktopColumns === "3" ? "lg:grid-cols-3" : desktopColumns === "5" ? "lg:grid-cols-5" : "lg:grid-cols-4";
    const compact = sectionSettings.cardDensity === "compact";
    const headingCentered = sectionSettings.headingAlign !== "left";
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
          {/* Three columns keep a centred heading in the middle of the page, whatever the link beside it says. */}
          <div className={headingCentered ? "sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-end" : "sm:flex sm:items-end sm:justify-between"}>
            <div className={headingCentered ? "sm:col-start-2" : ""}>
              <SectionHeading section={section} fallback="New Arrivals" centered={headingCentered} />
            </div>
            {section.buttonText && section.buttonLink ? (
              <SmartLink href={section.buttonLink} className="hidden shrink-0 justify-self-end border-b border-slate-950 pb-1 text-xs font-black uppercase tracking-[0.22em] text-slate-950 transition hover:text-slate-500 sm:inline-flex">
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
              {sectionProducts.map(productCard)}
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

  if (section.type === "shop_look" || section.type === "product_tabs" || section.type === "shop_videos") {
    const [Block, title] = shopBlocks[section.type];
    return <Block section={section} heading={<SectionHeading section={section} fallback={title} centered />} currency={settings.currencySymbol || settings.currency} />;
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
        {section.image ? <WidePhoto src={section.image} sizes="(min-width: 1280px) 1150px, 90vw" alt={section.title} loading="lazy" decoding="async" className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover" /> : null}
        {section.description ? <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">{section.description}</p> : null}
        {section.buttonText && section.buttonLink ? <SmartLink href={section.buttonLink} className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-6 py-3 text-sm font-bold text-on-brand transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">{section.buttonText}</SmartLink> : null}
      </div>
    </section>
  );
}

function getSectionProducts(section: PageSection, sources: { products: Product[]; latestProducts: Product[]; featuredProducts: Product[] }) {
  if (section.linkedProducts.length) return section.linkedProducts.filter((product) => product.isActive !== false);
  if (section.dataSource === "featured_products") return sources.featuredProducts.length ? sources.featuredProducts : sources.products.filter((product) => product.isFeatured);
  // The API looks through the whole shop for these two. None sent means there are none.
  if (section.dataSource === "sale_products" || section.dataSource === "category_products") return [];
  return sources.latestProducts;
}

function SectionHeading({ section, fallback, centered = false }: { section: PageSection; fallback: string; centered?: boolean }) {
  const settings = section.settings ?? {};
  const isCollectionSection = section.type === "category_grid" || section.type === "collection_grid";
  const isProductSection = section.type === "product_grid" || section.type in shopBlocks;
  const rawTitle = section.title || fallback;
  const title = isCollectionSection && /edit$/i.test(rawTitle.trim()) ? (section.type === "collection_grid" ? "Shop by Collection" : "Shop by Category") : rawTitle;
  const showDescription = section.type in shopBlocks || (isCollectionSection || isProductSection ? settings.showDescription === true : false);

  return (
    <div className={`${centered ? "mx-auto text-center" : ""} px-4 sm:px-6 lg:px-8`}>
      {isCollectionSection ? <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-600">{section.subtitle || (section.type === "collection_grid" ? "Curated collections" : "Shop the edit")}</p> : section.subtitle ? <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-500">{section.subtitle}</p> : null}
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
  const titleMode = settings.titleDisplayMode ?? "always";
  const showTitle = titleMode !== "hidden";
  const hoverTitle = titleMode === "hover";
  const showButton = settings.showButton !== false;
  const cardStyle = settings.cardStyle ?? "editorial";
  const buttonText = section.buttonText || "Shop Now";
  const aspectClass = settings.aspectRatio === "3/4" ? "aspect-[3/4]" : settings.aspectRatio === "1/1" ? "aspect-square" : settings.aspectRatio === "4/3" ? "aspect-[4/3]" : "aspect-[4/5]";
  const radiusClass = settings.borderRadius === "small" ? "rounded-md" : settings.borderRadius === "large" ? "rounded-2xl" : "rounded-xl";
  const objectPosition = settings.imageFocalPoint === "top" ? "center top" : settings.imageFocalPoint === "bottom" ? "center bottom" : settings.imageFocalPoint === "left" ? "left center" : settings.imageFocalPoint === "right" ? "right center" : "center center";
  const overlayClass = settings.overlayStrength === "dark" ? "from-black/85 via-black/25" : settings.overlayStrength === "light" ? "from-black/45 via-black/5" : "from-black/70 via-black/10";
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
              {...responsiveImage(item.image, cardPhoto.widths, cardPhoto.defaultWidth)}
              sizes={cardPhoto.sizes}
              alt=""
              loading="lazy"
              decoding="async"
              className={`h-full w-full bg-slate-200 transition duration-700 motion-reduce:transition-none group-hover:scale-[1.055] group-focus-visible:scale-[1.055] ${settings.imageFit === "contain" ? "object-contain" : "object-cover"}`}
              style={{ objectPosition }}
            />
          ) : (
            <div className="h-full w-full bg-slate-200" aria-hidden="true" />
          )}
          <div className={`pointer-events-none absolute inset-0 bg-gradient-to-b from-black/0 via-black/0 ${isMinimal ? "to-black/10" : "to-black/30"} transition duration-500 group-hover:to-black/45 group-focus-visible:to-black/45`} />
          <div className={`pointer-events-none absolute inset-x-0 bottom-0 h-[78%] bg-gradient-to-t ${isMinimal ? "from-black/40 via-black/5" : overlayClass} to-transparent transition duration-500 group-hover:from-black/90 group-focus-visible:from-black/90`} />
          <div className="absolute inset-x-0 bottom-0 flex translate-y-0 flex-col items-center gap-3 px-4 pb-5 text-center text-white sm:translate-y-5 sm:opacity-90 sm:transition sm:duration-500 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100 lg:pb-8">
            {effectiveShowTitle ? <h3 className={`line-clamp-2 max-w-full break-words text-sm font-black uppercase leading-snug tracking-[0.1em] drop-shadow sm:max-w-[90%] sm:text-lg sm:tracking-[0.16em] ${hoverTitle && cardStyle !== "boutique" ? "sm:opacity-0 sm:transition sm:duration-500 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100" : ""}`}>{item.name}</h3> : null}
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
          <p className={`text-[11px] font-black uppercase tracking-[0.36em] ${dark ? "text-white/60" : "text-[#6e5e50]"}`}>{section.subtitle?.trim() || "Verified Style Notes"}</p>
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
      {eyebrow ? <p className={`text-[11px] font-black uppercase tracking-[0.3em] ${light ? "text-[#6e5e50]" : "text-white/60"}`}>{eyebrow}</p> : null}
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
      <p className={`mt-2 text-xs font-semibold ${light ? "text-[#6e5e50]" : "text-white/60"}`}>{privacy}</p>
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
        <div role="img" className="flex gap-0.5 text-[13px] leading-none" aria-label={`${rating} out of 5 stars`}>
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
      renderLink={renderRouterLink}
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
function ServiceStrip({ settings }: { settings: Settings }) {
  const payments = paymentOptions(settings).map((method) => method.label).join(" or ");
  const email = shopEmail(settings);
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
