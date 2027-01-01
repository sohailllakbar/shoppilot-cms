import { contrastRatio } from "../heroCore/colors";
import type { HeroAdvisory } from "../heroTextOverImage/advisories";
import { photoPanels, wordsPanels } from "./panels";
import type { SplitConfig } from "./types";
import { say } from "../words";

/**
 * Friendly "worth a look" notes for a split that is technically valid. Contrast
 * is exact here: the words sit on a flat panel colour, so there is no photo to
 * guess about.
 */
export const splitAdvisories = (config: SplitConfig, now: Date = new Date()): HeroAdvisory[] => {
  const notes: HeroAdvisory[] = [];

  const photos = photoPanels(config);
  if (config.visibility.devices.mobile && photos.some((panel) => panel.images.desktop && !panel.images.mobile)) {
    notes.push({ id: "phone-photo", message: "Phones will show your desktop photo cropped. Add a tall phone photo (for example 900 × 1200) so it looks made for mobile." });
  }
  if (photos.some((panel) => panel.images.desktop && !panel.altText.trim())) {
    notes.push({ id: "alt", message: "Describe your photo in a few words so people using screen readers (and Google) understand it." });
  }

  for (const panel of wordsPanels(config)) {
    const heading = contrastRatio(panel.typography.headingColor, panel.background.color);
    const description = contrastRatio(panel.typography.descriptionColor, panel.background.color);
    if ((heading !== null && heading < 3) || (description !== null && description < 4.5)) {
      notes.push({ id: "contrast", message: say("Some of the text is hard to read on the panel colour. Try a lighter or darker text colour, or pick a style.") });
      break;
    }
  }

  for (const panel of wordsPanels(config)) {
    const { countdown } = panel.promo;
    if (countdown.enabled && countdown.endsAt && new Date(countdown.endsAt).getTime() <= now.getTime() && !countdown.hideWhenEnded) {
      notes.push({ id: "countdown", message: "Your countdown has already finished. Pick a new end time, or let it hide itself when it ends." });
      break;
    }
  }

  if (!config.schedule.alwaysShow && config.schedule.endDate && config.schedule.endDate < now.toISOString().slice(0, 10)) {
    notes.push({ id: "schedule", message: "The schedule's end date is in the past, so this hero won't appear on your website." });
  }

  if (wordsPanels(config).some((panel) => panel.content.heading.trim().length > 60)) {
    notes.push({ id: "long-heading", message: "The heading is long. Short headlines (under about 60 characters) read faster, especially on phones." });
  }

  if (wordsPanels(config).every((panel) => !panel.responsive.base.showPrimaryButton && !panel.responsive.base.showSecondaryButton)) {
    notes.push({ id: "no-buttons", message: "No buttons are showing. A button such as “Shop now” gives visitors a clear next step." });
  }

  return notes;
};
