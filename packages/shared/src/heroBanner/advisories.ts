import type { HeroAdvisory } from "../heroTextOverImage/advisories";
import { bannerShapeRatio } from "./options";
import type { BannerConfig, BannerShape } from "./types";

const ratioOf = (shape: BannerShape): number | null => {
  if (shape === "natural") return null;
  const [w, h] = bannerShapeRatio[shape].split("/").map((part) => Number(part.trim()));
  return w && h ? w / h : null;
};

/**
 * Friendly "worth a look" notes for a banner that is technically valid. A
 * banner is a designed picture, so the useful advice is about the picture:
 * is there one for phones, is it sharp enough, is it described, and does a
 * fixed shape cut a lot of it off.
 */
export const bannerAdvisories = (config: BannerConfig, now: Date = new Date()): HeroAdvisory[] => {
  const notes: HeroAdvisory[] = [];
  const { desktop, mobile } = config.images;

  if (desktop && config.visibility.devices.mobile && !mobile) {
    notes.push({
      id: "phone-banner",
      message: "Phones will show your wide banner small. Add a phone version (for example 900 × 1200) so the text on it stays easy to read."
    });
  }

  if (desktop && desktop.width > 0 && desktop.width < 1400) {
    notes.push({ id: "sharp", message: `Your banner is ${desktop.width}px wide. Around 1920px wide keeps it sharp on large screens.` });
  }

  if (desktop && !config.altText.trim()) {
    notes.push({ id: "alt", message: "Describe your banner in a few words (include any text written on it) so people using screen readers and Google understand it." });
  }

  for (const device of ["desktop", "tablet", "mobile"] as const) {
    const image = config.images[device] ?? desktop;
    const target = ratioOf(config.sizing[device].shape);
    if (!image || !target || !image.width || !image.height) continue;
    const imageRatio = image.width / image.height;
    const visible = target > imageRatio ? imageRatio / target : target / imageRatio;
    if (visible < 0.7) {
      notes.push({
        id: `crop-${device}`,
        message: `On ${device === "mobile" ? "phones" : device} about ${Math.round((1 - visible) * 100)}% of your banner is cropped. Choose “Whole banner” to show all of it.`
      });
    }
  }

  if (!config.schedule.alwaysShow && config.schedule.endDate && config.schedule.endDate < now.toISOString().slice(0, 10)) {
    notes.push({ id: "schedule", message: "The schedule's end date is in the past, so this banner won't appear on your website." });
  }

  return notes;
};
