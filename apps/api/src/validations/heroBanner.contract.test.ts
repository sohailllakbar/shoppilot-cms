import { describe, expect, it } from "vitest";
import { bannerAdvisories } from "../../../../packages/shared/src/heroBanner/advisories";
import { buildBannerCss } from "../../../../packages/shared/src/heroBanner/css";
import { cloneBannerConfig, createDefaultBannerConfig } from "../../../../packages/shared/src/heroBanner/defaults";
import { configFromLegacyBanner } from "../../../../packages/shared/src/heroBanner/legacy";
import { bannerPublishProblems, normalizeBannerConfig } from "../../../../packages/shared/src/heroBanner/normalize";
import { bannerConfigSchema, publishableBannerSchema } from "./heroBanner.validation";

const image = (url = "https://res.cloudinary.com/demo/image/upload/v1/banner.jpg", width = 1920, height = 800) => ({ url, width, height });

const withDesktop = () => {
  const config = createDefaultBannerConfig();
  config.images.desktop = image();
  return config;
};

describe("Full Banner contract (shared model ⇄ API schema)", () => {
  it("accepts the shared default as a draft but not as a publishable banner", () => {
    const config = createDefaultBannerConfig();
    expect(bannerConfigSchema.safeParse(config).success).toBe(true);
    expect(publishableBannerSchema.safeParse(config).success).toBe(false);
    expect(bannerPublishProblems(config)).toContain("Add your banner image.");
  });

  it("accepts a complete banner for publishing, and the shared normalizer leaves it unchanged", () => {
    const config = withDesktop();
    config.images.mobile = image("https://res.cloudinary.com/demo/image/upload/v1/phone.jpg", 900, 1200);
    config.altText = "Winter sale: up to 40% off";
    config.link = { type: "collection", value: "winter-sale", label: "Winter sale" };
    expect(publishableBannerSchema.safeParse(config).success).toBe(true);
    expect(normalizeBannerConfig(config)).toEqual(config);
    expect(bannerPublishProblems(config)).toEqual([]);
  });

  it("rejects an unknown field and a bad link, like the shared normalizer would drop them", () => {
    const config = withDesktop() as unknown as Record<string, unknown>;
    expect(bannerConfigSchema.safeParse({ ...config, surprise: true }).success).toBe(false);
    const bad = withDesktop();
    bad.link = { type: "custom", value: "javascript:alert(1)", label: "" };
    expect(bannerConfigSchema.safeParse(bad).success).toBe(false);
    expect(normalizeBannerConfig(bad).link.value).toBe("");
  });

  it("normalizes junk into a valid draft", () => {
    const result = normalizeBannerConfig({ frame: { radius: 9999 }, sizing: { mobile: { shape: "nope" } }, hover: "spin" });
    expect(result.frame.radius).toBe(48);
    expect(result.sizing.mobile.shape).toBe("natural");
    expect(result.hover).toBe("none");
    expect(bannerConfigSchema.safeParse(result).success).toBe(true);
  });

  it("requires a complete schedule and at least one device, in both layers", () => {
    const scheduled = withDesktop();
    scheduled.schedule = { alwaysShow: false, startDate: "2026-12-24", endDate: null };
    expect(bannerConfigSchema.safeParse(scheduled).success).toBe(false);
    expect(bannerPublishProblems(scheduled).join(" ")).toMatch(/start and an end date/);

    const hidden = withDesktop();
    hidden.visibility.devices = { desktop: false, tablet: false, mobile: false };
    expect(bannerConfigSchema.safeParse(hidden).success).toBe(false);
    expect(bannerPublishProblems(hidden).join(" ")).toMatch(/at least one device/);
  });
});

describe("Full Banner stylesheet", () => {
  it("shows the whole banner by default, and fixes a shape only per device when chosen", () => {
    const config = withDesktop();
    const natural = buildBannerCss(config);
    expect(natural).toContain("aspect-ratio:auto");
    expect(natural).not.toContain("aspect-ratio:3 / 1");

    const cropped = cloneBannerConfig(config);
    cropped.sizing.desktop.shape = "ultra_wide";
    cropped.sizing.mobile.shape = "portrait";
    const css = buildBannerCss(cropped);
    expect(css).toContain("aspect-ratio:3 / 1");
    expect(css).toContain("@container ban (width < 640px)");
    expect(css).toContain("aspect-ratio:4 / 5");
  });

  it("only emits hover zoom when asked, and hides the banner on switched-off devices", () => {
    const config = withDesktop();
    expect(buildBannerCss(config)).not.toContain("scale(1.035)");
    config.hover = "zoom";
    config.visibility.devices.tablet = false;
    const css = buildBannerCss(config);
    expect(css).toContain("scale(1.035)");
    expect(css).toContain("display:none");
  });
});

describe("Full Banner advisories", () => {
  it("nudges for a phone version, alt text and a sharper file", () => {
    const config = createDefaultBannerConfig();
    config.images.desktop = image("https://res.cloudinary.com/demo/image/upload/v1/small.jpg", 1000, 400);
    const ids = bannerAdvisories(config).map((note) => note.id);
    expect(ids).toEqual(expect.arrayContaining(["phone-banner", "sharp", "alt"]));
  });

  it("warns when a fixed shape would crop a lot, and stays quiet for a clean banner", () => {
    const config = withDesktop();
    config.altText = "Spring edit";
    config.images.mobile = image("https://res.cloudinary.com/demo/image/upload/v1/phone.jpg", 900, 1200);
    expect(bannerAdvisories(config)).toEqual([]);

    config.sizing.desktop.shape = "square";
    expect(bannerAdvisories(config).map((note) => note.id)).toContain("crop-desktop");
  });
});

describe("Full Banner from the classic fields", () => {
  it("carries the images, alt text, link and visibility over", () => {
    const config = configFromLegacyBanner({
      bannerImage: "https://res.cloudinary.com/demo/image/upload/v1/old.jpg",
      mobileBannerImage: "https://res.cloudinary.com/demo/image/upload/v1/old-phone.jpg",
      desktopImageWidth: 2000,
      desktopImageHeight: 800,
      imageAlt: "Eid collection",
      primaryButtonLink: "/collections/eid",
      primaryButtonTarget: "new_tab",
      isEnabled: true,
      deviceVisibility: ["desktop", "mobile"]
    });
    expect(config.images.desktop?.width).toBe(2000);
    expect(config.images.mobile?.url).toContain("old-phone");
    expect(config.altText).toBe("Eid collection");
    expect(config.link).toMatchObject({ type: "custom", value: "/collections/eid" });
    expect(config.newTab).toBe(true);
    expect(config.visibility.devices).toEqual({ desktop: true, tablet: false, mobile: true });
    expect(bannerConfigSchema.safeParse(config).success).toBe(true);
  });
});
