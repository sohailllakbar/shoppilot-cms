import type { HeroAdvisory } from "../heroTextOverImage/advisories";
import { pickImageForDevice } from "../heroCore/images";
import { closestSliderShape, hiddenBySliderShape, sliderShapeLabels } from "./options";
import { SLIDER_MAX_SLIDES, type SliderConfig } from "./types";

export const sliderAdvisories = (config: SliderConfig, now: Date = new Date()): HeroAdvisory[] => {
  const notes: HeroAdvisory[] = [];
  const active = config.slides.filter((slide) => slide.active && slide.images.desktop);

  if (active.length === 1) notes.push({ id: "one-slide", message: "Only one slide is on, so nothing will slide. Add another slide, or use the Full Banner layout for a single banner." });
  if (active.length >= 6) notes.push({ id: "many", message: `${active.length} slides is a lot — most visitors only see the first one or two. Four or fewer works best.` });
  if (config.visibility.devices.mobile && active.some((slide) => !slide.images.mobile)) {
    notes.push({ id: "phone-banner", message: "Some slides have no phone version, so phones will show a cropped middle of the wide banner. Add a phone banner (for example 900 × 1125) to each slide." });
  }
  for (const [device, name] of [["desktop", "computers"], ["tablet", "tablets"], ["mobile", "phones"]] as const) {
    if (!config.visibility.devices[device]) continue;
    // A phone showing the wide banner is covered by the note above.
    const pictures = active.map((slide) => (device === "mobile" ? slide.images.mobile : pickImageForDevice(slide.images, device))).filter((image) => image !== null);
    const { shape } = config.sizing[device];
    const worst = [...pictures].sort((a, b) => hiddenBySliderShape(shape, b.width, b.height) - hiddenBySliderShape(shape, a.width, a.height))[0];
    const hidden = worst ? Math.round(hiddenBySliderShape(shape, worst.width, worst.height) * 100) : 0;
    if (!worst || hidden < 12) continue;
    const better = closestSliderShape(worst.width, worst.height);
    notes.push({
      id: `crop-${device}`,
      message:
        better === shape
          ? `On ${name}, about ${hidden}% of a banner is cut off. Check that no words are missing in the preview.`
          : `On ${name}, about ${hidden}% of a banner is cut off. Under “Size & frame”, choose “${sliderShapeLabels[better]}” for ${name} to show more of it.`
    });
  }
  if (active.some((slide) => slide.images.desktop && slide.images.desktop.width > 0 && slide.images.desktop.width < 1400)) {
    notes.push({ id: "sharp", message: "Some banners are narrower than 1400px and may look soft on large screens. Around 1920px wide is safest." });
  }
  if (active.some((slide) => !slide.altText.trim())) {
    notes.push({ id: "alt", message: "Describe each slide in a few words (including any text written on it) for screen readers and Google." });
  }
  const today = now.toISOString().slice(0, 10);
  if (active.some((slide) => slide.endDate && slide.endDate < today)) {
    notes.push({ id: "slide-expired", message: "A slide's end date is in the past, so it won't appear on your website." });
  }
  if (config.autoplay.enabled && config.autoplay.seconds < 4) {
    notes.push({ id: "fast", message: "Slides change quickly. 5–7 seconds gives people time to read." });
  }
  if (config.slides.length >= SLIDER_MAX_SLIDES) notes.push({ id: "max", message: `You've reached the limit of ${SLIDER_MAX_SLIDES} slides.` });
  if (!config.schedule.alwaysShow && config.schedule.endDate && config.schedule.endDate < now.toISOString().slice(0, 10)) {
    notes.push({ id: "schedule", message: "The schedule's end date is in the past, so this slider won't appear on your website." });
  }
  return notes;
};
