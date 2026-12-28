import { standardHomeSectionPlace, t, type StandardHomeSection } from "@shoppilot/shared";
import type { PageSection } from "./loader";

const base = {
  description: "",
  image: "",
  buttonText: "",
  buttonLink: "",
  linkedCategory: null,
  linkedProducts: [],
  linkedBanner: null,
  isActive: true
};

/** What the home page shows until the owner saves their own section of that type. See standardHomeSections in @shoppilot/shared. */
export const standardSections = (): Record<StandardHomeSection, PageSection> => ({
  category_grid: {
    ...base,
    _id: "standard-home-categories",
    type: "category_grid",
    title: t("Shop by Category"),
    subtitle: "",
    buttonText: t("Shop Now"),
    dataSource: "categories",
    layout: "grid",
    sortOrder: standardHomeSectionPlace.category_grid,
    settings: { titleDisplayMode: "always", desktopColumns: "4", mobileColumns: "2", headingAlign: "center", cardStyle: "minimal" }
  },
  product_grid: {
    ...base,
    _id: "standard-home-new-arrivals",
    type: "product_grid",
    title: t("New Arrivals"),
    subtitle: "",
    buttonText: t("View all"),
    buttonLink: "/products",
    dataSource: "latest_products",
    layout: "carousel",
    sortOrder: standardHomeSectionPlace.product_grid,
    settings: { cardDensity: "editorial", desktopColumns: "4", mobileColumns: "2", headingAlign: "center", showWishlist: true, showQuickAdd: true, carouselRows: "1" }
  },
  reviews: {
    ...base,
    _id: "standard-home-reviews",
    type: "reviews",
    title: t("What our customers say"),
    subtitle: "",
    description: "",
    dataSource: "reviews",
    layout: "grid",
    sortOrder: standardHomeSectionPlace.reviews,
    settings: {
      testimonialLayout: "cards",
      testimonialLimit: 6,
      testimonialMotion: "float",
      testimonialTone: "light",
      testimonialSpeed: "normal",
      headingAlign: "center",
      showDescription: true
    }
  },
  newsletter: {
    ...base,
    _id: "standard-home-newsletter",
    type: "newsletter",
    title: t("Be the first to know"),
    subtitle: "",
    description: t("New arrivals and offers, sent with care."),
    buttonText: t("Subscribe"),
    dataSource: "manual",
    layout: "split",
    sortOrder: standardHomeSectionPlace.newsletter,
    settings: {
      newsletterLayout: "editorial",
      newsletterTone: "dark",
      incentiveText: "",
      privacyText: t("No spam. Only news from our shop."),
      emailPlaceholder: t("Your email address"),
      submitButtonText: t("Subscribe"),
      showIncentive: false
    }
  }
});
