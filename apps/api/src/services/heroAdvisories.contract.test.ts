import { describe, expect, it } from "vitest";
import { cloneConfig, createDefaultConfig } from "../../../../packages/shared/src/heroTextOverImage/defaults";
import { applyOverlayPreset } from "../../../../packages/shared/src/heroCore/overlay";
import { heroAdvisories } from "../../../../packages/shared/src/heroTextOverImage/advisories";

const ids = (config: ReturnType<typeof createDefaultConfig>, context = {}) => heroAdvisories(config, context).map((note) => note.id);
const withPhoto = () => {
  const config = cloneConfig(createDefaultConfig());
  config.background.images.desktop = { url: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg", width: 2000, height: 1000 };
  config.content.heading = "Summer Edit";
  return config;
};

describe("hero advisories", () => {
  it("asks for a photo description and nothing else on an otherwise fine hero", () => {
    const config = withPhoto();
    expect(ids(config)).toContain("alt");
    config.background.altText = "Two models in linen";
    expect(ids(config)).not.toContain("alt");
  });

  it("notes a missing photo", () => {
    expect(ids(createDefaultConfig())).toContain("no-photo");
  });

  it("flags white text over a bright part of the photo, but not over a dark one", () => {
    const config = withPhoto();
    config.background.altText = "x";
    config.typography.headingColor = "#ffffff";
    config.overlay = applyOverlayPreset("none");
    expect(ids(config, { photoLuminance: 0.95 })).toContain("contrast");
    expect(ids(config, { photoLuminance: 0.1 })).not.toContain("contrast");
  });

  it("flags a finished countdown and a schedule in the past", () => {
    const config = withPhoto();
    config.promo.countdown = { ...config.promo.countdown, enabled: true, endsAt: "2020-01-01T00:00:00.000Z", hideWhenEnded: false };
    config.schedule = { alwaysShow: false, startDate: "2020-01-01", endDate: "2020-01-02" };
    const found = ids(config, { now: new Date("2026-12-10T00:00:00Z") });
    expect(found).toContain("countdown");
    expect(found).toContain("schedule");
  });
});
