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
    subtitle: "Shop the edit",
    buttonText: "Shop Now",
    dataSource: "categories",
    layout: "grid",
    sortOrder: standardHomeSectionPlace.category_grid,
    settings: { titleDisplayMode: "always", desktopColumns: "3", mobileColumns: "2", headingAlign: "center" }
  },
  product_grid: {
    ...base,
    _id: "standard-home-new-arrivals",
    type: "product_grid",
    title: "New Arrivals",
    subtitle: "Fresh picks",
    buttonText: "View all",
    buttonLink: "/products",
    dataSource: "latest_products",
    layout: "carousel",
    sortOrder: standardHomeSectionPlace.product_grid,
    settings: { cardDensity: "editorial", desktopColumns: "4", mobileColumns: "2", headingAlign: "center", showWishlist: true }
  },
  reviews: {
    ...base,
    _id: "standard-home-reviews",
    type: "reviews",
    title: "Style Customers Trust",
    subtitle: "Verified reviews",
    description: "Real feedback from shoppers who chose the latest fashion picks.",
    dataSource: "reviews",
    layout: "grid",
    sortOrder: standardHomeSectionPlace.reviews,
    settings: {
      testimonialLayout: "editorial",
      testimonialLimit: 6,
      testimonialMotion: "showcase",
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
    title: "Join the Style List",
    subtitle: "Members First",
    description: "Get private drops, styling edits, and early access offers before they reach the storefront.",
    buttonText: "Subscribe",
    dataSource: "manual",
    layout: "split",
    sortOrder: standardHomeSectionPlace.newsletter,
    settings: {
      newsletterLayout: "editorial",
      newsletterTone: "dark",
      incentiveText: "Early access to new arrivals, limited edits, and seasonal sale previews.",
      privacyText: "No spam. Just curated fashion notes and store offers.",
      emailPlaceholder: "Enter your email address",
      submitButtonText: "Subscribe",
      showIncentive: true
    }
  }
};
