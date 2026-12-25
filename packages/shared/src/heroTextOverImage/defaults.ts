import { defaultPrimaryButton, defaultSecondaryButton } from "../heroCore/defaults";
import { applyOverlayPreset } from "./overlay";
import {
  TEXT_OVER_IMAGE_SCHEMA_VERSION,
  type HeroDeviceValues,
  type TextOverImageConfig
} from "./types";

export const defaultDeviceValues = (): HeroDeviceValues => ({
  height: { preset: "large", custom: 680 },
  contentPosition: "center_left",
  textAlign: "left",
  contentMaxWidth: 620,
  paddingX: 64,
  paddingY: 64,
  contentGap: 20,
  imageFocal: { x: 50, y: 50 },
  imageZoom: 100,
  headingSize: 64,
  descriptionSize: 18,
  buttonsLayout: "inline",
  buttonsFullWidth: false,
  showEyebrow: true,
  showHighlight: true,
  showDescription: true,
  showPrimaryButton: true,
  showSecondaryButton: false
});

/**
 * A hero that looks finished the moment it exists: a left-aligned editorial
 * block over a gradient that darkens only the text side, white type, one
 * solid button. Mobile needs no overrides to look right — inherited sizes are
 * capped to the container width by the CSS builder (see `css.ts`).
 */
export const createDefaultConfig = (): TextOverImageConfig => ({
  schemaVersion: TEXT_OVER_IMAGE_SCHEMA_VERSION,
  layout: "text_over_image",
  content: {
    eyebrow: "New Collection",
    heading: "Discover Elegant Fashion for Every Occasion",
    highlight: "",
    highlightPlacement: "newline",
    description: "Explore premium clothing, everyday styles, and curated collections designed to make you feel your best."
  },
  typography: {
    fontFamily: "theme",
    headingWeight: 700,
    headingLineHeight: 1.05,
    headingLetterSpacing: -15,
    headingColor: "#ffffff",
    descriptionColor: "#f1f5f9",
    eyebrowSize: 13,
    eyebrowColor: "#ffffff",
    eyebrowUppercase: true,
    highlightColor: "#e8c9a0",
    headingUppercase: false,
    headingItalic: false,
    highlightStyle: "color",
    eyebrowStyle: "plain",
    textShadow: "none"
  },
  background: {
    images: { desktop: null, tablet: null, mobile: null },
    altText: "",
    fit: "cover",
    fallbackColor: "#111827",
    filter: "none",
    kenBurns: false,
    video: null
  },
  frame: {
    width: "full",
    customWidth: 1200,
    marginTop: 0,
    marginBottom: 0,
    radius: 0,
    contentOffsetX: 0,
    contentOffsetY: 0
  },
  overlay: applyOverlayPreset("left_gradient"),
  panel: { enabled: false, color: "#000000", opacity: 35, padding: 32, radius: 12 },
  buttons: {
    primary: defaultPrimaryButton(),
    secondary: defaultSecondaryButton(),
    gap: 12,
    align: "auto"
  },
  animation: { type: "fade", duration: 600, delay: 0, stagger: false },
  advanced: { anchorId: "", className: "", headingTag: "h1", ariaLabel: "" },
  promo: {
    badge: { enabled: false, text: "SALE", style: "solid", background: "#e11d48", color: "#ffffff", placement: "above_label" },
    countdown: { enabled: false, endsAt: null, label: "Ends in", style: "boxes", hideWhenEnded: true },
    trust: { enabled: false, items: ["Free delivery", "Easy returns", "Secure checkout"] },
    heroLink: { type: "none", value: "", label: "" }
  },
  visibility: { enabled: true, devices: { desktop: true, tablet: true, mobile: true } },
  schedule: { alwaysShow: true, startDate: null, endDate: null },
  responsive: { base: defaultDeviceValues(), tablet: {}, mobile: {} },
  copy: { tablet: {}, mobile: {} }
});

/** Type-safe deep clone for plain JSON config values. */
export const cloneConfig = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
