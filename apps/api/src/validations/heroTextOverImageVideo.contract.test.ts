import { describe, expect, it } from "vitest";
import { buildHeroCss } from "../../../../packages/shared/src/heroTextOverImage/css";
import { createDefaultConfig } from "../../../../packages/shared/src/heroTextOverImage/defaults";
import { isVideoUrl, normalizeConfig } from "../../../../packages/shared/src/heroTextOverImage/normalize";
import { heroConfigSchema } from "./heroTextOverImage.validation";

describe("Text Over Image background video", () => {
  it("defaults to no video and the default config is valid", () => {
    const config = createDefaultConfig();
    expect(config.background.video).toBeNull();
    expect(heroConfigSchema.safeParse(config).success).toBe(true);
  });

  it("accepts an https mp4/webm or Cloudinary video and round-trips through the normalizer", () => {
    for (const url of ["https://cdn.example.com/hero.mp4", "https://cdn.example.com/a/hero.webm?v=2", "https://res.cloudinary.com/demo/video/upload/v1/hero"]) {
      const config = createDefaultConfig();
      config.background.video = { url, mobile: "photo" };
      expect(heroConfigSchema.safeParse(config).success).toBe(true);
      expect(normalizeConfig(config).background.video).toEqual({ url, mobile: "photo" });
    }
  });

  it("rejects unsafe or non-video links in the API and drops them in the normalizer", () => {
    for (const url of ["http://cdn.example.com/hero.mp4", "javascript:alert(1)", "https://cdn.example.com/page.html", "/uploads/hero.mp4"]) {
      const config = createDefaultConfig();
      config.background.video = { url, mobile: "video" };
      expect(heroConfigSchema.safeParse(config).success).toBe(false);
      expect(isVideoUrl(url)).toBe(false);
      expect(normalizeConfig(config).background.video).toBeNull();
    }
  });

  it("defaults phones to the photo when the setting is unreadable", () => {
    const config = createDefaultConfig();
    expect(normalizeConfig({ ...config, background: { ...config.background, video: { url: "https://cdn.example.com/h.mp4", mobile: "bogus" } } }).background.video?.mobile).toBe("photo");
    expect(buildHeroCss(config)).toContain(".toi__video");
  });
});
