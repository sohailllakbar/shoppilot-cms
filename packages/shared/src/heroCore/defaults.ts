import type { HeroButton } from "./types";

/**
 * The two buttons every hero style starts with: a filled white pill that says
 * "Shop Now", and an outlined one (hidden until the merchant turns it on) that
 * points at the categories. They look right on a dark photo or a dark panel.
 */
export const defaultPrimaryButton = (): HeroButton => ({
  label: "Shop Now",
  link: { type: "page", value: "/products", label: "All products" },
  variant: "solid",
  size: "lg",
  background: "#ffffff",
  color: "#111827",
  borderColor: "#ffffff",
  borderWidth: 0,
  radius: 999,
  icon: "arrow_right",
  iconPosition: "right",
  hover: "lift",
  newTab: false
});

export const defaultSecondaryButton = (): HeroButton => ({
  label: "View Collections",
  link: { type: "page", value: "/categories", label: "All categories" },
  variant: "outline",
  size: "lg",
  background: "transparent",
  color: "#ffffff",
  borderColor: "#ffffff",
  borderWidth: 2,
  radius: 999,
  icon: "none",
  iconPosition: "right",
  hover: "fill",
  newTab: false
});
