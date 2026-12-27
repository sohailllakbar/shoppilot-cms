import { questionsOf, readBeforeAfter, readNeedLinks, readPromiseLine, readQuestions, readStory, standardHomeSections } from "@shoppilot/shared";
import { BeforeAfter, NeedLinks, NewsletterBand, PhotoLinks, PromiseLine, PromoBanner, Questions, ReviewWall, SectionHeading, Story } from "@shoppilot/shared/react";
import type { ReactNode } from "react";
import { Link, useLoaderData } from "react-router-dom";
import { HeroSection, hasMainHeading } from "../../components/HeroSection";
import { NewsletterSignup } from "../../components/NewsletterSignup";
import { ProductCard } from "../../components/ProductCard";
import { ProductRowCarousel } from "../../components/ProductRowCarousel";
import { WidePhoto } from "../../components/StorePhoto";
import { paymentOptions, productImage, shopEmail, type Category, type Collection, type Product } from "../../lib/storefront";
import { fallbackSettings, type HomeLoaderData, type PageSection, type Question, type Settings, type Testimonial } from "./loader";
import { standardSections } from "./standardSections";
import { ProductTabs } from "../../components/home/ProductTabs";
import { ShopLook } from "../../components/home/ShopLook";
import { ShopVideos } from "../../components/home/ShopVideos";
import { renderRouterLink } from "../../components/renderRouterLink";

const formatMoney = (value: number, settings: Settings) => `${settings.currencySymbol || settings.currency} ${new Intl.NumberFormat("en-PK").format(value)}`;

export default function HomePage() {
  const { settingsResponse, categoriesData, collectionsData, productsData, featuredData, sectionsData, heroData, testimonialsData, questions } = useLoaderData() as HomeLoaderData;

  const settings = { ...fallbackSettings, ...settingsResponse.settings };
  const latestProducts = productsData.items;
  const featuredProducts = featuredData.items;
  const products = featuredProducts.length ? featuredProducts : latestProducts;
  // Without a photo and without a product there is nothing to look at behind it.
  const categories = categoriesData.items.filter((category) => category.isActive !== false && category.coverImage);
  const collections = collectionsData.collections.filter((collection) => collection.isActive !== false && collection.coverImage);
  const testimonials = testimonialsData.reviews;
  // The hero has its own builder and its own answer from the API.
  const savedSections = sectionsData.sections.filter((section) => section.type !== "hero");
  const automaticSections = standardHomeSections({
    savedTypes: sectionsData.savedTypes ?? savedSections.map((section) => section.type),
    categoriesWithPhoto: categories.length,
    products: latestProducts.length,
    reviews: testimonials.length
  }).map((type) => standardSections[type]);
  const sections = [...savedSections, ...automaticSections].sort((left, right) => left.sortOrder - right.sortOrder);

  return (
    <div className="overflow-x-clip bg-page text-slate-950">
      {hasMainHeading(heroData.hero) ? null : <h1 className="sr-only">{settings.storeName}</h1>}
      <HeroSection hero={heroData.hero} />
      {sections.map((section) => (
        <DynamicSection key={section._id} section={section} settings={settings} categories={categories} collections={collections} products={products} latestProducts={latestProducts} featuredProducts={featuredProducts} testimonials={testimonials} questions={questions} />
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

function DynamicSection({ section, settings, categories, collections, products, latestProducts, featuredProducts, testimonials, questions }: { section: PageSection; settings: Settings; categories: Category[]; collections: Collection[]; products: Product[]; latestProducts: Product[]; featuredProducts: Product[]; testimonials: Testimonial[]; questions: Question[] }) {
  if (section.type === "promise_line") return <PromiseLine {...readPromiseLine(section.settings)} />;
  if (section.type === "need_links") return <NeedLinks {...readNeedLinks(section.settings)} heading={wordsOf(section, "What are you looking for?")} renderLink={renderRouterLink} />;
  if (section.type === "before_after") return <BeforeAfter {...readBeforeAfter(section.settings)} heading={wordsOf(section, "See the difference")} />;
  if (section.type === "story") {
    const { eyebrow, title } = wordsOf(section, "Our story");
    return <Story {...readStory(section.settings)} eyebrow={eyebrow} title={title} text={section.description ?? ""} image={section.image} buttonText={section.buttonText} renderLink={renderRouterLink} />;
  }

  if (section.type === "faqs") {
    const { shown, hasMore } = questionsOf(questions, readQuestions(section.settings));
    return <Questions heading={wordsOf(section, "Questions and answers")} items={shown.map(({ _id, question, answer }) => ({ id: _id, question, answer }))} allHref={hasMore ? "/faqs" : undefined} renderLink={renderRouterLink} />;
  }

  if (section.type === "category_grid" || section.type === "collection_grid") {
    const isCollections = section.type === "collection_grid";
    const items = isCollections ? collections : categories;
    // Shoppers should not read about what the store has not added yet.
    if (!items.length) return null;
    return (
      <PhotoLinks
        heading={headingOf(section, isCollections ? "Shop by Collection" : "Shop by Category")}
        items={items.map((item) => ({ id: item._id, name: item.name, image: item.coverImage, href: `/${isCollections ? "collections" : "categories"}/${item.slug}` }))}
        look={section.settings}
        buttonText={section.buttonText || "Shop now"}
        renderLink={renderRouterLink}
      />
    );
  }

  if (section.type === "product_grid") {
    const sectionSettings = section.settings ?? {};
    const productDesktopColumns = sectionSettings.desktopColumns === "3" || sectionSettings.desktopColumns === "5" ? sectionSettings.desktopColumns : "4";
    const productsPerRow = Number(sectionSettings.productsPerRow ?? "10") || 10;
    const carouselRows = Number(sectionSettings.carouselRows ?? "2") || 2;
    const maxProducts = Math.max(1, productsPerRow * carouselRows);
    const sectionProducts = getSectionProducts(section, { products, latestProducts, featuredProducts }).slice(0, maxProducts);
    if (!sectionProducts.length) return null;
    const desktopColumns = sectionSettings.desktopColumns ?? "4";
    // Fewer products than columns: they share the row instead of leaving a hole at its end.
    const columns = Math.min(Number(desktopColumns) || 4, sectionProducts.length);
    const columnClass = { 1: "mx-auto max-w-sm", 2: "mx-auto max-w-3xl grid-cols-2", 3: "grid-cols-2 md:grid-cols-3", 4: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4", 5: "grid-cols-2 md:grid-cols-3 lg:grid-cols-5" }[columns];
    const compact = sectionSettings.cardDensity === "compact";
    const headingCentered = sectionSettings.headingAlign !== "left";
    const isEditorial = sectionSettings.cardDensity === "editorial" || !sectionSettings.cardDensity;
    const showDescription = sectionSettings.showDescription === true;
    const animateCards = sectionSettings.animateCards !== false;
    const rowLayout = isEditorial && animateCards ? "carousel" : sectionSettings.rowLayout ?? section.layout;
    const isCarousel = rowLayout === "carousel" && sectionProducts.length > 3;
    const productCard = (product: Product) => (
      <div key={product._id} className={animateCards ? "rise" : undefined}>
        <ProductCard
          product={product}
          currency={settings.currencySymbol || settings.currency}
          compact={compact}
          showDescription={showDescription}
          showCategory={!isEditorial}
          showQuickAdd={sectionSettings.showQuickAdd !== false}
          showWishlist={sectionSettings.showWishlist !== false}
          showStock={!isEditorial && sectionSettings.showStock === true}
        />
      </div>
    );

    return (
      <section className="bg-page py-12 sm:py-16 lg:py-20">
        <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-6 lg:px-8">
          {/* Three columns keep a centred heading in the middle of the page, whatever the link beside it says. */}
          <div className={headingCentered ? "sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-end sm:gap-4" : "sm:flex sm:items-end sm:justify-between sm:gap-6"}>
            <div className={headingCentered ? "sm:col-start-2" : ""}>
              <SectionHeading {...headingOf(section, "New Arrivals")} />
            </div>
            {section.buttonText && section.buttonLink ? (
              <SmartLink href={section.buttonLink} className="link-quiet hidden shrink-0 justify-self-end font-medium underline sm:inline-flex">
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
            <div className={`mt-6 grid gap-x-3 gap-y-8 sm:mt-9 sm:gap-x-4 lg:gap-x-5 lg:gap-y-10 ${columnClass}`}>
              {sectionProducts.map(productCard)}
            </div>
          )}
          {section.buttonText && section.buttonLink ? (
            <SmartLink href={section.buttonLink} className="btn btn-outline mt-8 w-full sm:hidden">
              {section.buttonText}
            </SmartLink>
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
    return <Block section={section} heading={<div className="px-4 sm:px-6"><SectionHeading {...headingOf(section, title)} align="center" /></div>} currency={settings.currencySymbol || settings.currency} />;
  }

  if (section.type === "reviews") {
    const look = section.settings ?? {};
    return (
      <ReviewWall
        heading={{
          eyebrow: section.subtitle?.trim(),
          title: section.title?.trim() || "What our customers say",
          description: look.showDescription === false ? undefined : section.description?.trim(),
          align: look.headingAlign === "left" ? "left" : "center"
        }}
        items={testimonials.flatMap((review) => {
          const text = review.comment?.trim() || review.title?.trim();
          const product = typeof review.product === "object" ? review.product : null;
          return text
            ? { id: review._id, name: review.customerName?.trim() || "Customer", rating: review.rating, title: review.title?.trim(), text, product: product?.slug ? { name: product.name, href: `/products/${product.slug}`, photo: productImage(product) } : null }
            : [];
        })}
        look={{ layout: look.testimonialLayout, motion: look.testimonialMotion, tone: look.testimonialTone, speed: look.testimonialSpeed, limit: look.testimonialLimit }}
        buttonText={section.buttonText}
        buttonLink={section.buttonLink}
        renderLink={renderRouterLink}
      />
    );
  }

  if (section.type === "newsletter") {
    const look = section.settings ?? {};
    const isDark = (look.newsletterTone ?? "dark") === "dark";
    return (
      <NewsletterBand
        eyebrow={section.subtitle?.trim()}
        title={section.title?.trim() || "Be the first to know"}
        description={section.description?.trim() || `New arrivals and private offers from ${settings.storeName}, sent with care.`}
        incentive={look.showIncentive === false ? undefined : look.incentiveText?.trim()}
        privacy={look.privacyText?.trim() || "No spam. Only news from our shop."}
        layout={look.newsletterLayout}
        tone={look.newsletterTone}
        form={<NewsletterSignup placeholder={look.emailPlaceholder || "Your email address"} buttonText={look.submitButtonText || section.buttonText || "Subscribe"} source="website_footer" tags={["storefront", "home-newsletter"]} tone={isDark ? "light" : "dark"} />}
      />
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
      <SectionHeading eyebrow={section.subtitle} title={section.title || "About us"} align="center" />
      {section.image ? <WidePhoto src={section.image} sizes="(min-width: 960px) 850px, 95vw" alt="" loading="lazy" decoding="async" className="mt-8 aspect-[16/9] w-full rounded-photo object-cover" /> : null}
      {section.description ? <p className="mx-auto mt-6 max-w-2xl whitespace-pre-wrap text-[15px] leading-7 text-slate-700">{section.description}</p> : null}
      {section.buttonText && section.buttonLink ? (
        <p className="mt-8 text-center">
          <SmartLink href={section.buttonLink} className="btn btn-primary">{section.buttonText}</SmartLink>
        </p>
      ) : null}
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

const wordsOf = (section: PageSection, fallback: string) => ({ eyebrow: section.subtitle?.trim(), title: section.title?.trim() || fallback, description: section.description?.trim() });

/** The words above a section. The owner decides about the longer text. */
function headingOf(section: PageSection, fallback: string) {
  const settings = section.settings ?? {};
  return {
    eyebrow: section.subtitle?.trim(),
    title: section.title?.trim() || fallback,
    description: section.type in shopBlocks || settings.showDescription === true ? section.description?.trim() : undefined,
    align: settings.headingAlign === "left" ? ("left" as const) : ("center" as const)
  };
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

/** What the shop promises, in one quiet line. Only what the settings really say. */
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
    <section aria-label="Delivery, payment and support" className="border-t border-slate-200 bg-page">
      <ul className="mx-auto grid max-w-[1400px] gap-5 px-5 py-9 sm:grid-flow-col sm:auto-cols-auto sm:justify-around sm:gap-8 sm:px-6 sm:py-10 lg:px-10">
        {items.map((item) => (
          <li key={item.title} className="flex min-w-0 items-center gap-4">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0 text-slate-950" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d={item.icon} /></svg>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-950">{item.title}</p>
              <p className="break-words text-sm leading-6 text-slate-600">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
