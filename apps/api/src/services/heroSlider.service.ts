import { publishableSliderSchema, resolveLinkHref, type SliderConfigInput } from "../validations/heroSlider.validation.js";
import { createLayoutEngine } from "./heroLayoutDraft.service.js";

/**
 * Draft / publish for the Banner Slider. The flow is the shared engine in
 * heroLayoutDraft.service.ts; this file only says where the slider lives and how
 * it maps onto the classic flat fields (the classic slider's `slides`).
 */
const legacyMirror = (config: SliderConfigInput) => {
  const active = config.slides.filter((slide) => slide.active);
  return {
    heroStyle: "slider" as const,
    isEnabled: config.visibility.enabled,
    deviceVisibility: (["desktop", "tablet", "mobile"] as const).filter((device) => config.visibility.devices[device]),
    autoSlide: config.autoplay.enabled,
    slideDuration: config.autoplay.seconds * 1000,
    slides: active.map((slide, index) => ({
      title: "",
      subtitle: "",
      eyebrowText: "",
      badgeText: "",
      desktopImage: slide.images.desktop?.url ?? "",
      mobileImage: slide.images.mobile?.url ?? "",
      imageAlt: slide.altText,
      primaryButtonText: "",
      primaryButtonLink: resolveLinkHref(slide.link.type, slide.link.value) ?? "",
      showPrimaryButton: false,
      secondaryButtonText: "",
      secondaryButtonLink: "",
      showSecondaryButton: false,
      sortOrder: index,
      isActive: true
    }))
  };
};

const engine = createLayoutEngine<SliderConfigInput>({
  field: "slider",
  heroStyle: "slider",
  publishable: publishableSliderSchema,
  mirror: legacyMirror
});

export const sliderState = engine.stateOf;
export const getSlider = engine.getState;
export const saveSliderDraft = engine.saveDraft;
export const discardSliderDraft = engine.discardDraft;
export const publishSlider = engine.publish;
export const listSliderVersions = engine.listVersions;
export const restoreSliderVersion = engine.restoreVersion;
