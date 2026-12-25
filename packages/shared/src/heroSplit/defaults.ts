import { defaultPrimaryButton, defaultSecondaryButton } from "../heroCore/defaults";
import { defaultPromoParts } from "../heroCore/promo";
import { SPLIT_DEFAULT_RADIUS } from "./options";
import {
  SPLIT_SCHEMA_VERSION,
  type SplitConfig,
  type SplitPhotoPanel,
  type SplitPhotoValues,
  type SplitRowValues,
  type SplitWordsPanel,
  type SplitWordsValues
} from "./types";

export const defaultRowValues = (): SplitRowValues => ({
  arrangement: "side_by_side",
  ratio: "50_50",
  height: { preset: "medium", custom: 620 },
  stackOrder: "photo_first"
});

export const defaultPhotoValues = (): SplitPhotoValues => ({ focal: { x: 50, y: 50 }, zoom: 100 });

export const defaultWordsValues = (): SplitWordsValues => ({
  align: "left",
  position: "middle",
  paddingX: 56,
  paddingY: 40,
  contentMaxWidth: 520,
  contentGap: 20,
  headingSize: 52,
  descriptionSize: 18,
  buttonsLayout: "inline",
  buttonsFullWidth: false,
  showEyebrow: true,
  showHighlight: true,
  showDescription: true,
  showPrimaryButton: true,
  showSecondaryButton: false
});

/** Buttons for the light words panel the default split ships with. */
const ivoryPrimary = () => ({ ...defaultPrimaryButton(), background: "#1c1917", color: "#ffffff", borderColor: "#1c1917" });
const ivorySecondary = () => ({ ...defaultSecondaryButton(), background: "transparent", color: "#1c1917", borderColor: "#1c1917" });

export const createDefaultPhotoPanel = (id = "photo"): SplitPhotoPanel => ({
  id,
  kind: "photo",
  images: { desktop: null, tablet: null, mobile: null },
  altText: "",
  fit: "cover",
  fallbackColor: "#e7e0d6",
  radius: SPLIT_DEFAULT_RADIUS,
  look: { filter: "none", kenBurns: false },
  responsive: { base: defaultPhotoValues(), tablet: {}, mobile: {} }
});

export const createDefaultWordsPanel = (id = "words"): SplitWordsPanel => ({
  id,
  kind: "words",
  content: {
    eyebrow: "New Collection",
    heading: "Discover Elegant Fashion for Every Occasion",
    highlight: "",
    highlightPlacement: "newline",
    description: "Explore premium clothing, everyday styles, and curated collections designed to make you feel your best."
  },
  typography: {
    fontFamily: "playfair",
    headingWeight: 600,
    headingLineHeight: 1.08,
    headingLetterSpacing: -10,
    headingColor: "#1c1917",
    descriptionColor: "#57534e",
    eyebrowSize: 12,
    eyebrowColor: "#8a6a43",
    eyebrowUppercase: true,
    highlightColor: "#8a6a43",
    headingUppercase: false,
    headingItalic: false,
    highlightStyle: "italic",
    eyebrowStyle: "plain"
  },
  promo: defaultPromoParts(),
  buttons: { primary: ivoryPrimary(), secondary: ivorySecondary(), gap: 12, align: "auto" },
  background: { color: "#f5efe6" },
  radius: SPLIT_DEFAULT_RADIUS,
  responsive: { base: defaultWordsValues(), tablet: {}, mobile: {} },
  copy: { tablet: {}, mobile: {} }
});

/**
 * A split that looks finished the moment it exists: a photo on the left, a dark
 * text panel on the right, side by side on tablets and wider, stacked on a
 * phone. It is also what the classic Split looked like, so a hero upgraded from
 * the old form starts here and only changes where the merchant had chosen
 * something else.
 */
export const createDefaultSplitConfig = (): SplitConfig => ({
  schemaVersion: SPLIT_SCHEMA_VERSION,
  layout: "split",
  panels: [createDefaultPhotoPanel(), createDefaultWordsPanel()],
  row: {
    frame: { width: "contained", customWidth: 1200, marginTop: 24, marginBottom: 24 },
    gap: 0,
    responsive: { base: defaultRowValues(), tablet: {}, mobile: { arrangement: "stacked" } }
  },
  advanced: { anchorId: "", className: "", headingTag: "h1", ariaLabel: "" },
  visibility: { enabled: true, devices: { desktop: true, tablet: true, mobile: true } },
  schedule: { alwaysShow: true, startDate: null, endDate: null }
});

/** Type-safe deep clone for plain JSON config values. */
export const cloneSplitConfig = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
