import type { StoreLookId } from "../models/settings.model.js";
import type { HeroConfigInput } from "../validations/heroTextOverImage.validation.js";
import type { SplitConfigInput } from "../validations/heroSplit.validation.js";
import type { KitHero } from "./types.js";

/** The corners of the buttons of each look, so that the first button of a shop fits the others (shared: storeLook.ts). */
export const buttonCorners: Record<StoreLookId, number> = { clean: 2, magazine: 0, fine: 0, soft: 999, bold: 8, warm: 4 };

export type KitLink = { type: "page" | "category" | "collection" | "custom"; value: string; label: string };
type Picture = { url: string; width: number; height: number };
type Focal = { x: number; y: number };
type Words = { eyebrow: string; heading: string; description: string; button: [label: string, link: KitLink]; second?: [label: string, link: KitLink] };

const promo = () => ({
  badge: { enabled: false, text: "SALE", style: "solid" as const, background: "#e11d48", color: "#ffffff" },
  countdown: { enabled: false, endsAt: null, label: "Ends in", style: "boxes" as const, hideWhenEnded: true },
  trust: { enabled: false, items: ["Free delivery", "Easy returns", "Secure checkout"] }
});
const button = ([label, link]: Words["button"], corner: number, colours: { background: string; color: string; borderColor: string }) => ({
  label,
  link,
  variant: "solid" as const,
  size: "lg" as const,
  ...colours,
  borderWidth: 0,
  radius: corner,
  icon: "none" as const,
  iconPosition: "right" as const,
  hover: "lift" as const,
  newTab: false
});
const secondButton = (second: Words["second"], corner: number, colour: string) => ({
  ...button(second ?? ["See everything", { type: "page", value: "/products", label: "All products" }], corner, { background: "transparent", color: colour, borderColor: colour }),
  variant: "outline" as const,
  borderWidth: 1,
  hover: "fill" as const
});

/** Words on one large photo, dark behind the words only. */
export const photoHero = (
  words: Words & {
    image: Picture;
    alt: string;
    focal: Focal;
    phoneFocal: Focal;
    /** Dark photos need less shade behind the words. */
    shade?: number;
    /** On which side of a wide screen the words stand. */
    side?: "left" | "right";
  },
  corner: number
): KitHero => {
  const side = words.side ?? "left";
  const config: HeroConfigInput = {
    schemaVersion: 2,
    layout: "text_over_image",
    content: { eyebrow: words.eyebrow, heading: words.heading, highlight: "", highlightPlacement: "newline", description: words.description },
    typography: {
      fontFamily: "theme",
      headingWeight: 700,
      headingLineHeight: 1.05,
      headingLetterSpacing: -10,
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
    background: { images: { desktop: words.image, tablet: null, mobile: null }, altText: words.alt, fit: "cover", fallbackColor: "#1c1917", filter: "none", kenBurns: false, video: null },
    frame: { width: "full", customWidth: 1200, marginTop: 0, marginBottom: 0, radius: 0, contentOffsetX: 0, contentOffsetY: 0 },
    overlay: {
      enabled: true,
      preset: "custom",
      type: "linear",
      color: "#000000",
      opacity: 100,
      angle: side === "left" ? 90 : 270,
      radialPosition: "center",
      stops: [
        { color: "#000000", opacity: words.shade ?? 70, position: 0 },
        { color: "#000000", opacity: 0, position: 70 }
      ]
    },
    panel: { enabled: false, color: "#000000", opacity: 35, padding: 32, radius: 12 },
    buttons: { primary: button(words.button, corner, { background: "#ffffff", color: "#111827", borderColor: "#ffffff" }), secondary: secondButton(words.second, corner, "#ffffff"), gap: 12, align: "auto" },
    animation: { type: "fade", duration: 600, delay: 0, stagger: false },
    advanced: { anchorId: "", className: "", headingTag: "h1", ariaLabel: "" },
    promo: { ...promo(), badge: { ...promo().badge, placement: "above_label" }, heroLink: { type: "none", value: "", label: "" } },
    visibility: { enabled: true, devices: { desktop: true, tablet: true, mobile: true } },
    schedule: { alwaysShow: true, startDate: null, endDate: null },
    responsive: {
      base: {
        height: { preset: "large", custom: 680 },
        contentPosition: `center_${side}`,
        textAlign: "left",
        contentMaxWidth: 560,
        paddingX: 64,
        paddingY: 64,
        contentGap: 20,
        imageFocal: words.focal,
        imageZoom: 100,
        headingSize: 64,
        descriptionSize: 18,
        buttonsLayout: "inline",
        buttonsFullWidth: false,
        showEyebrow: true,
        showHighlight: true,
        showDescription: true,
        showPrimaryButton: true,
        showSecondaryButton: Boolean(words.second)
      },
      tablet: {},
      mobile: { contentPosition: "bottom_left", headingSize: 38, paddingX: 20, paddingY: 32, buttonsLayout: "stacked", buttonsFullWidth: true, imageFocal: words.phoneFocal }
    },
    copy: { tablet: {}, mobile: {} }
  };
  return { style: "text_over_image", config };
};

/** A photo on one side and calm words on a coloured ground beside it. On a phone the photo comes first. */
export const splitHero = (
  words: Words & {
    image: Picture;
    alt: string;
    focal: Focal;
    /** Where the photo stands on a wide screen. */
    photo: "left" | "right";
    ratio?: "50_50" | "60_40" | "40_60";
    /** From side to side, or with air around it. */
    isWide?: boolean;
    ground: string;
    colours?: { heading: string; text: string; eyebrow: string };
    boxCorner?: number;
  },
  look: { corner: number; primary: string }
): KitHero => {
  const { heading, text, eyebrow } = words.colours ?? { heading: "#1c1917", text: "#57534e", eyebrow: "#57534e" };
  const onDark = Boolean(words.colours);
  const main = onDark ? { background: "#ffffff", color: "#111827", borderColor: "#ffffff" } : { background: look.primary, color: "#ffffff", borderColor: look.primary };
  const corner = words.boxCorner ?? 0;
  const photo: SplitConfigInput["panels"][number] = {
    id: "photo",
    kind: "photo",
    images: { desktop: words.image, tablet: null, mobile: null },
    altText: words.alt,
    fit: "cover",
    fallbackColor: words.ground,
    radius: corner,
    look: { filter: "none", kenBurns: false },
    responsive: { base: { focal: words.focal, zoom: 100 }, tablet: {}, mobile: {} }
  };
  const text1: SplitConfigInput["panels"][number] = {
    id: "words",
    kind: "words",
    content: { eyebrow: words.eyebrow, heading: words.heading, highlight: "", highlightPlacement: "newline", description: words.description },
    typography: {
      fontFamily: "theme",
      headingWeight: 700,
      headingLineHeight: 1.08,
      headingLetterSpacing: -10,
      headingColor: heading,
      descriptionColor: text,
      eyebrowSize: 13,
      eyebrowColor: eyebrow,
      eyebrowUppercase: true,
      highlightColor: heading,
      headingUppercase: false,
      headingItalic: false,
      highlightStyle: "italic",
      eyebrowStyle: "plain"
    },
    promo: promo(),
    buttons: { primary: button(words.button, look.corner, main), secondary: secondButton(words.second, look.corner, heading), gap: 12, align: "auto" },
    background: { color: words.ground },
    radius: corner,
    responsive: {
      base: {
        align: "left",
        position: "middle",
        paddingX: 64,
        paddingY: 40,
        contentMaxWidth: 520,
        contentGap: 20,
        headingSize: 56,
        descriptionSize: 18,
        buttonsLayout: "inline",
        buttonsFullWidth: false,
        showEyebrow: true,
        showHighlight: true,
        showDescription: true,
        showPrimaryButton: true,
        showSecondaryButton: Boolean(words.second)
      },
      tablet: { headingSize: 40, paddingX: 32 },
      mobile: { headingSize: 36, paddingX: 20, paddingY: 32, buttonsLayout: "stacked", buttonsFullWidth: true }
    },
    copy: { tablet: {}, mobile: {} }
  };
  const config: SplitConfigInput = {
    schemaVersion: 2,
    layout: "split",
    panels: words.photo === "left" ? [photo, text1] : [text1, photo],
    row: {
      frame: words.isWide === false ? { width: "contained", customWidth: 1200, marginTop: 24, marginBottom: 24 } : { width: "full", customWidth: 1200, marginTop: 0, marginBottom: 0 },
      gap: 0,
      responsive: { base: { arrangement: "side_by_side", ratio: words.ratio ?? "50_50", height: { preset: "medium", custom: 620 }, stackOrder: "photo_first" }, tablet: {}, mobile: { arrangement: "stacked" } }
    },
    advanced: { anchorId: "", className: "", headingTag: "h1", ariaLabel: "" },
    visibility: { enabled: true, devices: { desktop: true, tablet: true, mobile: true } },
    schedule: { alwaysShow: true, startDate: null, endDate: null }
  };
  return { style: "split", config };
};
