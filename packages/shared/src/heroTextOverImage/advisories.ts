import { blendHex, contrastRatio } from "./colors";
import { overlayBackdropSample } from "./overlay";
import type { TextOverImageConfig } from "./types";
import { say } from "../words";

/** A suggestion shown before publishing. Never blocks: `publishProblems` does that. */
export type HeroAdvisory = {
  id:
    | "alt"
    | "contrast"
    | "countdown"
    | "schedule"
    | "long-heading"
    | "no-photo"
    | "no-buttons"
    | "phone-photo"
    | "phone-banner"
    | "sharp"
    | "crop-desktop"
    | "crop-tablet"
    | "crop-mobile"
    | "slide-expired"
    | "one-slide"
    | "many"
    | "fast"
    | "max";
  message: string;
};

export type AdvisoryContext = {
  /** Brightness (0 dark … 1 light) of the part of the photo the text sits over, when the photo could be read. */
  photoLuminance?: number | null;
  /** Today as `YYYY-MM-DD` in the store's time zone; defaults to the browser's today. */
  today?: string;
  now?: Date;
};

const grey = (luminance: number) => {
  const channel = Math.round(Math.min(1, Math.max(0, luminance)) * 255).toString(16).padStart(2, "0");
  return `#${channel}${channel}${channel}`;
};

/**
 * Friendly "worth a look" notes for a hero that is technically valid. They are
 * advice for a merchant who isn't a designer, so each one says what to do.
 * Contrast is judged against the real photo area under the text when we have it,
 * otherwise against a mid-grey stand-in.
 */
export const heroAdvisories = (config: TextOverImageConfig, context: AdvisoryContext = {}): HeroAdvisory[] => {
  const notes: HeroAdvisory[] = [];
  const photo = config.background.images.desktop;

  if (photo && !config.background.altText.trim()) {
    notes.push({ id: "alt", message: "Describe the photo in a few words so people using screen readers (and Google) understand it." });
  }
  if (photo && !config.background.images.mobile && config.visibility.devices.mobile) {
    notes.push({ id: "phone-photo", message: "Phones will show your wide desktop photo cropped. Add a tall phone photo (for example 900 × 1200) so it looks made for mobile." });
  }
  if (!photo) {
    notes.push({ id: "no-photo", message: say("There's no photo yet, so visitors will see a plain colour. A good campaign photo makes the biggest difference.") });
  }

  const sample = overlayBackdropSample(config.overlay);
  const base = context.photoLuminance != null ? grey(context.photoLuminance) : "#808080";
  const backdrop = sample ? blendHex(sample.color, sample.opacity, base) : base;
  const ratio = contrastRatio(config.typography.headingColor, backdrop);
  if (ratio !== null && ratio < 3 && !config.panel.enabled && config.content.heading.trim()) {
    notes.push({
      id: "contrast",
      message: context.photoLuminance != null ? "The heading will be hard to read over that part of your photo. Use “Fix readability” or a tint." : say("The heading colour may be hard to read over a photo. Use “Fix readability” or a tint.")
    });
  }

  const { countdown } = config.promo;
  const now = context.now ?? new Date();
  if (countdown.enabled && countdown.endsAt && new Date(countdown.endsAt).getTime() <= now.getTime() && !countdown.hideWhenEnded) {
    notes.push({ id: "countdown", message: "Your countdown has already finished. Pick a new end time, or let it hide itself when it ends." });
  }

  if (!config.schedule.alwaysShow && config.schedule.endDate) {
    const today = context.today ?? now.toISOString().slice(0, 10);
    if (config.schedule.endDate < today) notes.push({ id: "schedule", message: "The schedule's end date is in the past, so this hero won't appear on your website." });
  }

  if (config.content.heading.trim().length > 60) {
    notes.push({ id: "long-heading", message: "The heading is long. Short headlines (under about 60 characters) read faster, especially on phones." });
  }

  if (!config.responsive.base.showPrimaryButton && !config.responsive.base.showSecondaryButton) {
    notes.push({ id: "no-buttons", message: "No buttons are showing. A button such as “Shop now” gives visitors a clear next step." });
  }

  return notes;
};
