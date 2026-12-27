import { standardHomeSectionPlace, type StandardHomeSection } from "@shoppilot/shared";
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
export const standardSections: Record<StandardHomeSection, PageSection> = {
  category_grid: {
    ...base,
    _id: "standard-home-categories",
    type: "category_grid",
    title: "Shop by Category",
    subtitle: "",
    buttonText: "Shop Now",
    dataSource: "categories",
    layout: "grid",
    sortOrder: standardHomeSectionPlace.category_grid,
    settings: { titleDisplayMode: "always", desktopColumns: "4", mobileColumns: "2", headingAlign: "center", cardStyle: "minimal" }
  },
  product_grid: {
    ...base,
    _id: "standard-home-new-arrivals",
    type: "product_grid",
    title: "New Arrivals",
    subtitle: "",
    buttonText: "View all",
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
    title: "What our customers say",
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
    title: "Be the first to know",
    subtitle: "",
    description: "New arrivals and offers, sent with care.",
    buttonText: "Subscribe",
    dataSource: "manual",
    layout: "split",
    sortOrder: standardHomeSectionPlace.newsletter,
    settings: {
      newsletterLayout: "editorial",
      newsletterTone: "dark",
      incentiveText: "",
      privacyText: "No spam. Only news from our shop.",
      emailPlaceholder: "Your email address",
      submitButtonText: "Subscribe",
      showIncentive: false
    }
  }
};
