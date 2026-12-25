import { describe, expect, it } from "vitest";
import { configFromLegacyBanner } from "../../../../packages/shared/src/heroBanner/legacy";
import { configFromLegacySlider } from "../../../../packages/shared/src/heroSlider/legacy";
import { configFromLegacySplit } from "../../../../packages/shared/src/heroSplit/legacy";
import { configFromLegacyHero } from "../../../../packages/shared/src/heroTextOverImage/legacy";

const video = "https://res.cloudinary.com/shop/video/upload/eid.mp4";
const photo = "https://res.cloudinary.com/shop/image/upload/eid.jpg";
const december = { alwaysShow: false, startDate: "2026-12-01", endDate: "2026-12-31" };

describe("opening a hero from the first editor in the new builders", () => {
  it("keeps an old video hero's video, its photo, and that it plays on phones", () => {
    const config = configFromLegacyHero({ heroStyle: "video", title: "Eid", videoUrl: video, videoFallbackImage: photo });
    expect(config.background.video).toEqual({ url: video, mobile: "video" });
    expect(config.background.images.desktop?.url).toBe(photo);
  });

  it("does not bring back a video the owner had left behind in another style", () => {
    const config = configFromLegacyHero({ heroStyle: "background_image", title: "Eid", videoUrl: video, videoFallbackImage: photo });
    expect(config.background.video).toBeNull();
    expect(config.background.images.desktop).toBeNull();
  });

  it.each([
    ["Text Over Image", configFromLegacyHero(december)],
    ["Split", configFromLegacySplit(december)],
    ["Full Banner", configFromLegacyBanner(december)],
    ["Slider", configFromLegacySlider(december)]
  ])("keeps the first and last day (%s)", (_name, config) => {
    expect(config.schedule).toEqual(december);
  });

  it.each([
    ["Text Over Image", configFromLegacyHero({ isEnabled: false, deviceVisibility: ["mobile"] })],
    ["Split", configFromLegacySplit({ isEnabled: false, deviceVisibility: ["mobile"] })],
    ["Full Banner", configFromLegacyBanner({ isEnabled: false, deviceVisibility: ["mobile"] })],
    ["Slider", configFromLegacySlider({ isEnabled: false, deviceVisibility: ["mobile"] })]
  ])("keeps a hidden hero hidden, and its devices (%s)", (_name, config) => {
    expect(config.visibility).toEqual({ enabled: false, devices: { desktop: false, tablet: false, mobile: true } });
  });
});
