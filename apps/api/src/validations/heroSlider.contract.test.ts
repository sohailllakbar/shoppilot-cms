import { describe, expect, it } from "vitest";
import { sliderAdvisories } from "../../../../packages/shared/src/heroSlider/advisories";
import { buildSliderCss } from "../../../../packages/shared/src/heroSlider/css";
import { createDefaultSliderConfig, createSliderSlide, nextSlideId, setSlideImage } from "../../../../packages/shared/src/heroSlider/defaults";
import { normalizeSliderConfig, shownSlides, sliderPublishProblems } from "../../../../packages/shared/src/heroSlider/normalize";
import { sliderShapes } from "../../../../packages/shared/src/heroSlider/options";
import { publishableSliderSchema, sliderConfigSchema } from "./heroSlider.validation";

const image = (url = "https://res.cloudinary.com/demo/image/upload/v1/s.jpg", width = 1920, height = 840) => ({ url, width, height });

const twoSlides = () => {
  const config = createDefaultSliderConfig();
  config.slides[0].images.desktop = image();
  config.slides[0].images.mobile = image("https://res.cloudinary.com/demo/image/upload/v1/p.jpg", 900, 1125);
  config.slides[0].altText = "Winter sale";
  const second = createSliderSlide(nextSlideId(config));
  second.images.desktop = image("https://res.cloudinary.com/demo/image/upload/v1/s2.jpg");
  second.altText = "New arrivals";
  config.slides.push(second);
  return config;
};

describe("Banner Slider contract (shared model ⇄ API schema)", () => {
  it("accepts the default as a draft but not for publishing", () => {
    const config = createDefaultSliderConfig();
    expect(sliderConfigSchema.safeParse(config).success).toBe(true);
    expect(publishableSliderSchema.safeParse(config).success).toBe(false);
    expect(sliderPublishProblems(config)).toContain("Every slide that is on needs a banner image.");
  });

  it("accepts a complete slider and the normalizer leaves it unchanged", () => {
    const config = twoSlides();
    config.transition = "zoom";
    config.controls.indicator = "progress";
    expect(publishableSliderSchema.safeParse(config).success).toBe(true);
    expect(normalizeSliderConfig(config)).toEqual(config);
    expect(sliderPublishProblems(config)).toEqual([]);
  });

  it("rejects duplicate slide ids, unknown fields and bad links", () => {
    const config = twoSlides();
    config.slides[1].id = config.slides[0].id;
    expect(sliderConfigSchema.safeParse(config).success).toBe(false);
    expect(sliderConfigSchema.safeParse({ ...twoSlides(), surprise: 1 }).success).toBe(false);
    const bad = twoSlides();
    bad.slides[0].link = { type: "custom", value: "javascript:alert(1)", label: "" };
    expect(sliderConfigSchema.safeParse(bad).success).toBe(false);
  });

  it("normalizes junk into a valid draft and repairs duplicate ids", () => {
    const result = normalizeSliderConfig({ transition: "spin", speed: 99, autoplay: { seconds: 1 }, slides: [{ id: "a" }, { id: "a" }] });
    expect(result.transition).toBe("slide");
    expect(result.speed).toBe(2);
    expect(result.autoplay.seconds).toBe(2);
    expect(new Set(result.slides.map((slide) => slide.id)).size).toBe(2);
    expect(sliderConfigSchema.safeParse(result).success).toBe(true);
  });

  it("requires a turned-on slide, and hides slides without an image or turned off", () => {
    const config = twoSlides();
    config.slides.forEach((slide) => (slide.active = false));
    expect(publishableSliderSchema.safeParse(config).success).toBe(false);
    const mixed = twoSlides();
    mixed.slides[1].active = false;
    expect(shownSlides(mixed)).toHaveLength(1);
  });

  it("limits the number of slides", () => {
    const config = twoSlides();
    while (config.slides.length < 9) config.slides.push(createSliderSlide(nextSlideId(config)));
    expect(sliderConfigSchema.safeParse(config).success).toBe(false);
    expect(normalizeSliderConfig(config).slides).toHaveLength(8);
  });

  it("generates transition CSS and advises on a missing phone version", () => {
    const config = twoSlides();
    config.transition = "zoom";
    expect(buildSliderCss(config)).toContain(".sld__stack");
    expect(buildSliderCss({ ...config, transition: "slide" })).not.toContain("scale(1.08)");
    expect(sliderAdvisories(config).map((note) => note.id)).toContain("phone-banner");
  });
});

describe("Banner Slider shapes", () => {
  it("the server accepts every shape the builder offers", () => {
    for (const shape of sliderShapes) {
      const config = twoSlides();
      config.sizing.mobile.shape = shape;
      expect(sliderConfigSchema.safeParse(config).success).toBe(true);
      expect(normalizeSliderConfig(config).sizing.mobile.shape).toBe(shape);
    }
  });

  it("the first picture picks the shape that fits it, later ones and the owner's own choice are left alone", () => {
    const config = createDefaultSliderConfig();
    config.slides.push(createSliderSlide("slide-2"));
    setSlideImage(config, "slide-1", "desktop", image(undefined, 1920, 1080));
    expect(config.sizing).toEqual({ desktop: { shape: "standard" }, tablet: { shape: "standard" }, mobile: { shape: "classic" } });
    setSlideImage(config, "slide-1", "mobile", image(undefined, 900, 1125));
    expect(config.sizing.mobile.shape).toBe("portrait");
    setSlideImage(config, "slide-2", "desktop", image(undefined, 1500, 500));
    expect(config.sizing.desktop.shape).toBe("standard");
    setSlideImage(config, "slide-1", "mobile", null);
    expect(config.sizing.mobile.shape).toBe("classic");
    expect(sliderConfigSchema.safeParse(config).success).toBe(true);

    const chosen = createDefaultSliderConfig();
    chosen.sizing.mobile.shape = "square";
    setSlideImage(chosen, "slide-1", "mobile", image(undefined, 900, 1125));
    expect(chosen.sizing.mobile.shape).toBe("square");
  });

  it("keeps the usual shape for a picture whose size is unknown", () => {
    const config = createDefaultSliderConfig();
    setSlideImage(config, "slide-1", "mobile", image(undefined, 0, 0));
    expect(config.sizing.mobile.shape).toBe("classic");
  });

  it("says when a banner is cut off, and which shape shows more of it", () => {
    const config = twoSlides();
    expect(sliderAdvisories(config).some((note) => note.id === "crop-desktop")).toBe(false);
    const note = sliderAdvisories(config).find((entry) => entry.id === "crop-mobile");
    expect(note?.message).toContain("40%");
    expect(note?.message).toContain("Tall (4 : 5)");
    config.sizing.mobile.shape = "portrait";
    expect(sliderAdvisories(config).some((entry) => entry.id === "crop-mobile")).toBe(false);
  });
});

describe("Banner Slider per-slide dates", () => {
  it("validates, normalizes and applies a slide's own window", async () => {
    const { slideInWindow } = await import("../../../../packages/shared/src/heroSlider/normalize");
    const config = twoSlides();
    config.slides[1].startDate = "2026-12-20";
    config.slides[1].endDate = "2026-12-26";
    expect(sliderConfigSchema.safeParse(config).success).toBe(true);
    expect(normalizeSliderConfig(config)).toEqual(config);
    expect(shownSlides(config, "2026-12-10")).toHaveLength(1);
    expect(shownSlides(config, "2026-12-25")).toHaveLength(2);
    expect(shownSlides(config)).toHaveLength(2);
    expect(slideInWindow({ startDate: null, endDate: "2026-12-26" }, "2026-12-27")).toBe(false);
    config.slides[1].endDate = "2026-12-01";
    expect(sliderConfigSchema.safeParse(config).success).toBe(false);
    expect(sliderPublishProblems(config).join(" ")).toContain("end date");
  });

  it("the server drops slides outside their dates, in the store's day", async () => {
    const { liveSliderForToday } = await import("../services/heroSliderLive.service");
    expect(await liveSliderForToday(null)).toBeNull();
    const undated = twoSlides();
    expect(await liveSliderForToday(undated)).toBe(undated);
  });
});
