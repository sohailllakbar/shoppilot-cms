import { describe, expect, it } from "vitest";
import { overlayBackground, applyOverlayPreset } from "../../../../packages/shared/src/heroTextOverImage/overlay";
import {
  clearDeviceCopy,
  copyOverrideKeys,
  copySource,
  isCopyOverridden,
  resolveDeviceCopy,
  setDeviceCopy
} from "../../../../packages/shared/src/heroTextOverImage/copy";
import { createDefaultConfig, cloneConfig } from "../../../../packages/shared/src/heroTextOverImage/defaults";
import { buildHeroCss } from "../../../../packages/shared/src/heroTextOverImage/css";
import { optimizeImageUrl, imageSrcSet, isAllowedImageUrl, imageForDevice } from "../../../../packages/shared/src/heroTextOverImage/images";
import { configFromLegacyHero } from "../../../../packages/shared/src/heroTextOverImage/legacy";
import { hrefForLink, linkFromPath } from "../../../../packages/shared/src/heroTextOverImage/links";
import { normalizeConfig, publishProblems } from "../../../../packages/shared/src/heroTextOverImage/normalize";
import { heroStylePresets } from "../../../../packages/shared/src/heroTextOverImage/presets";
import {
  clearAllOverrides,
  clearDeviceOverride,
  resolveDeviceValues,
  setDeviceValue,
  valueSource
} from "../../../../packages/shared/src/heroTextOverImage/responsive";
import {
  TEXT_OVER_IMAGE_SCHEMA_VERSION as sharedSchemaVersion,
  type HeroLink,
  type TextOverImageConfig
} from "../../../../packages/shared/src/heroTextOverImage/types";
import {
  heroConfigSchema,
  publishableConfigSchema,
  resolveLinkHref,
  TEXT_OVER_IMAGE_SCHEMA_VERSION as apiSchemaVersion
} from "./heroTextOverImage.validation.js";

/**
 * This file is the seam between two codebases that cannot import each other:
 * the shared model the admin and storefront use, and the API's own zod
 * schema. If someone adds a field to one and forgets the other, these fail.
 * (It is excluded from `tsc` because it reaches outside `src` on purpose;
 * vitest resolves the imports itself.)
 */

const withImage = (config: TextOverImageConfig): TextOverImageConfig => {
  const next = cloneConfig(config);
  next.background.images.desktop = { url: "https://res.cloudinary.com/demo/image/upload/v1/shoppilot/uploads/a.jpg", width: 2400, height: 1200 };
  next.background.images.mobile = { url: "https://res.cloudinary.com/demo/image/upload/v1/shoppilot/uploads/m.jpg", width: 900, height: 1200 };
  return next;
};

describe("shared model <-> API schema contract", () => {
  it("accepts the default config unchanged", () => {
    const defaults = createDefaultConfig();
    const parsed = heroConfigSchema.safeParse(defaults);
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data).toEqual(defaults);
  });

  it("accepts every style preset applied to a populated hero", () => {
    for (const preset of heroStylePresets) {
      const config = preset.apply(withImage(createDefaultConfig()));
      const parsed = heroConfigSchema.safeParse(config);
      expect(parsed.success, `${preset.id}: ${parsed.success ? "" : JSON.stringify(parsed.error.issues)}`).toBe(true);
      expect(normalizeConfig(config)).toEqual(config);
    }
  });

  it("accepts every overlay preset", () => {
    for (const preset of ["none", "light", "balanced", "strong", "left_gradient", "bottom_gradient"] as const) {
      const config = createDefaultConfig();
      config.overlay = applyOverlayPreset(preset);
      expect(heroConfigSchema.safeParse(config).success, preset).toBe(true);
    }
  });

  it("accepts a config migrated from the classic hero fields", () => {
    const config = configFromLegacyHero({
      title: "Summer Edit",
      subtitle: "Light fabrics",
      eyebrowText: "New",
      desktopImage: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg",
      desktopImageWidth: 1920,
      desktopImageHeight: 900,
      textPosition: "bottom_left",
      textAlign: "left",
      heroSize: "tall",
      enableOverlay: true,
      overlayColor: "#000000",
      overlayOpacity: 40,
      primaryButtonText: "Shop",
      primaryButtonLink: "/products/silk-dress",
      secondaryButtonLink: "/collections",
      showSecondaryButton: true
    });
    expect(heroConfigSchema.safeParse(config).success).toBe(true);
    expect(config.buttons.primary.link).toMatchObject({ type: "product", value: "silk-dress" });
    expect(config.responsive.base.height).toEqual({ preset: "custom", custom: 780 });
    expect(config.overlay.preset).toBe("balanced");
  });

  it("survives arbitrary junk in normalizeConfig and still produces a valid config", () => {
    const junk: unknown[] = [
      null,
      undefined,
      "<script>alert(1)</script>",
      42,
      [],
      {},
      { content: "nope", responsive: { base: "x", tablet: 5, mobile: [] } },
      {
        content: { heading: "<img src=x onerror=alert(1)>Hello", eyebrow: 9 },
        typography: { headingColor: "red; background:url(//evil)", headingWeight: 1234, headingLineHeight: 99 },
        background: { images: { desktop: { url: "data:image/png;base64,AAAA", width: 1, height: 1 }, mobile: { url: "javascript:alert(1)" } } },
        buttons: { primary: { link: { type: "custom", value: "javascript:alert(1)" }, radius: -4 } },
        overlay: { stops: [{ color: "not a color" }], opacity: 900 },
        advanced: { anchorId: "1 bad id", className: "ok-class <b>bad</b>", headingTag: "script" },
        responsive: { base: { headingSize: 9999, contentPosition: "nowhere" }, mobile: { headingSize: "huge", showEyebrow: false } }
      }
    ];

    for (const value of junk) {
      const config = normalizeConfig(value);
      const parsed = heroConfigSchema.safeParse(config);
      expect(parsed.success, JSON.stringify(parsed.success ? "" : parsed.error.issues)).toBe(true);
    }

    const hostile = normalizeConfig(junk[junk.length - 1]);
    expect(hostile.background.images.desktop).toBeNull();
    expect(hostile.background.images.mobile).toBeNull();
    expect(hostile.content.heading).toBe("Hello");
    expect(hostile.typography.headingColor).toBe("#ffffff");
    expect(hostile.advanced.anchorId).toBe("");
    // Tags are stripped from text first; what is left must still be valid tokens.
    expect(hostile.advanced.className).toBe("ok-class bad");
    expect(hostile.advanced.headingTag).toBe("h1");
    expect(hostile.responsive.base.headingSize).toBe(140);
    expect(hostile.responsive.mobile).toEqual({ showEyebrow: false });
    expect(hrefForLink(hostile.buttons.primary.link)).toBeNull();
  });
});

describe("API schema rejections", () => {
  const base = () => createDefaultConfig();

  it("rejects unknown keys", () => {
    expect(heroConfigSchema.safeParse({ ...base(), extra: 1 }).success).toBe(false);
    const nested = base() as unknown as Record<string, Record<string, unknown>>;
    (nested.content as Record<string, unknown>).sneaky = "x";
    expect(heroConfigSchema.safeParse(nested).success).toBe(false);
  });

  it("rejects unsafe links and inline images", () => {
    const evilLink = base();
    evilLink.buttons.primary.link = { type: "custom", value: "javascript:alert(1)", label: "" };
    expect(heroConfigSchema.safeParse(evilLink).success).toBe(false);

    const protocolRelative = base();
    protocolRelative.buttons.primary.link = { type: "custom", value: "//evil.example.com", label: "" };
    expect(heroConfigSchema.safeParse(protocolRelative).success).toBe(false);

    const inline = base();
    inline.background.images.desktop = { url: "data:image/png;base64,AAAA", width: 10, height: 10 };
    expect(heroConfigSchema.safeParse(inline).success).toBe(false);
  });

  it("rejects html in text, bad colours and out-of-range numbers", () => {
    const html = base();
    html.content.heading = "Hello <b>world</b>";
    expect(heroConfigSchema.safeParse(html).success).toBe(false);

    const colour = base();
    colour.typography.headingColor = "red";
    expect(heroConfigSchema.safeParse(colour).success).toBe(false);

    const range = base();
    range.responsive.base.headingSize = 400;
    expect(heroConfigSchema.safeParse(range).success).toBe(false);

    const stops = base();
    stops.overlay.stops = [{ color: "#000000", opacity: 50, position: 0 }];
    expect(heroConfigSchema.safeParse(stops).success).toBe(false);
  });

  it("rejects an end date before the start date and a hero hidden on every device", () => {
    const schedule = base();
    schedule.schedule = { alwaysShow: false, startDate: "2026-12-25", endDate: "2026-12-01" };
    expect(heroConfigSchema.safeParse(schedule).success).toBe(false);

    const hidden = base();
    hidden.visibility.devices = { desktop: false, tablet: false, mobile: false };
    expect(heroConfigSchema.safeParse(hidden).success).toBe(false);
  });

  it("lets a draft be half-written but holds a publish to a heading and working buttons", () => {
    const draft = base();
    draft.content.heading = "";
    draft.buttons.primary.link = { type: "none", value: "", label: "" };
    expect(heroConfigSchema.safeParse(draft).success).toBe(true);
    expect(publishableConfigSchema.safeParse(draft).success).toBe(false);
    expect(publishProblems(draft)).toEqual(expect.arrayContaining(["Add a main heading.", "Main button needs a valid link."]));

    expect(publishableConfigSchema.safeParse(base()).success).toBe(true);
    expect(publishProblems(base())).toEqual([]);
  });
});

describe("link resolution parity", () => {
  const cases: HeroLink[] = [
    { type: "none", value: "", label: "" },
    { type: "page", value: "/contact", label: "" },
    { type: "page", value: "about-us", label: "" },
    { type: "page", value: "//evil", label: "" },
    { type: "product", value: "silk-midi-dress", label: "" },
    { type: "product", value: "bad slug", label: "" },
    { type: "collection", value: "summer", label: "" },
    { type: "category", value: "shoes", label: "" },
    { type: "custom", value: "https://example.com/path?x=1", label: "" },
    { type: "custom", value: "mailto:hello@example.com", label: "" },
    { type: "custom", value: "javascript:alert(1)", label: "" },
    { type: "custom", value: "data:text/html,hi", label: "" },
    { type: "custom", value: "/relative/path", label: "" },
    { type: "anchor", value: "new-arrivals", label: "" },
    { type: "anchor", value: "#new-arrivals", label: "" },
    { type: "anchor", value: "1bad", label: "" }
  ];

  it("resolves identically in the shared package and the API", () => {
    for (const link of cases) {
      expect(resolveLinkHref(link.type, link.value), JSON.stringify(link)).toBe(hrefForLink(link));
    }
  });

  it("reads classic free-text paths back into typed destinations", () => {
    expect(linkFromPath("/collections/summer")).toMatchObject({ type: "collection", value: "summer" });
    expect(linkFromPath("/pages/about")).toMatchObject({ type: "page", value: "about" });
    expect(linkFromPath("#sale")).toMatchObject({ type: "anchor", value: "sale" });
    expect(linkFromPath("https://x.test")).toMatchObject({ type: "custom" });
    expect(linkFromPath("/contact")).toMatchObject({ type: "page", value: "/contact" });
  });
});

describe("responsive cascade", () => {
  it("inherits desktop -> tablet -> mobile and tracks where each value comes from", () => {
    let config = createDefaultConfig();
    expect(resolveDeviceValues(config, "mobile").headingSize).toBe(64);
    expect(valueSource(config, "mobile", "headingSize")).toBe("desktop");

    config = setDeviceValue(config, "tablet", "headingSize", 48);
    expect(resolveDeviceValues(config, "tablet").headingSize).toBe(48);
    expect(resolveDeviceValues(config, "mobile").headingSize).toBe(48);
    expect(valueSource(config, "mobile", "headingSize")).toBe("tablet");

    config = setDeviceValue(config, "mobile", "headingSize", 30);
    expect(resolveDeviceValues(config, "mobile").headingSize).toBe(30);
    expect(resolveDeviceValues(config, "desktop").headingSize).toBe(64);

    config = clearDeviceOverride(config, "mobile", "headingSize");
    expect(resolveDeviceValues(config, "mobile").headingSize).toBe(48);
    expect(valueSource(config, "mobile", "headingSize")).toBe("tablet");
  });

  it("falls back to the desktop photo, never mobile -> tablet", () => {
    const config = withImage(createDefaultConfig());
    config.background.images.tablet = { url: "https://example.com/t.jpg", width: 1200, height: 900 };
    expect(imageForDevice(config, "tablet")?.url).toBe("https://example.com/t.jpg");
    expect(imageForDevice(config, "mobile")?.url).toContain("/m.jpg");
    config.background.images.mobile = null;
    expect(imageForDevice(config, "mobile")?.url).toContain("/a.jpg");
  });
});

describe("generated stylesheet", () => {
  it("never carries merchant-supplied text and scopes everything to the hero", () => {
    const config = normalizeConfig({
      content: { heading: "</style><script>alert(1)</script>", description: "} body{display:none}" },
      advanced: { className: "x{}", anchorId: "a</style>" }
    });
    const css = buildHeroCss(config, "weird</style>scope");
    expect(css).not.toContain("alert");
    expect(css).not.toContain("</style");
    expect(css).not.toContain("body{display:none}");
    expect(css).toContain(".toi-weirdstylescope .toi__frame");
  });

  it("uses container queries and restates only what changes per device", () => {
    let config = createDefaultConfig();
    config = setDeviceValue(config, "mobile", "contentPosition", "bottom_center");
    const css = buildHeroCss(config);
    expect(css).toContain("@container toi (width < 1024px)");
    expect(css).toContain("@container toi (width < 640px)");
    const mobileBlock = css.slice(css.indexOf("@container toi (width < 640px)"));
    expect(mobileBlock).toContain("justify-content:center");
    expect(mobileBlock).toContain("align-items:flex-end");
  });

  it("fits inherited sizes to the container but honours an explicit device value", () => {
    const inherited = buildHeroCss(createDefaultConfig());
    expect(inherited).toMatch(/\.toi-main \.toi__heading\{font-size:min\(64px,max\(24px,9\.6cqw\)\)\}/);

    const explicit = buildHeroCss(setDeviceValue(createDefaultConfig(), "mobile", "headingSize", 40));
    const mobileBlock = explicit.slice(explicit.indexOf("@container toi (width < 640px)"));
    expect(mobileBlock).toContain(".toi__heading{font-size:40px}");
  });

  it("hides the hero per device and respects reduced motion", () => {
    const config = createDefaultConfig();
    config.visibility.devices = { desktop: true, tablet: true, mobile: false };
    const css = buildHeroCss(config);
    expect(css).toContain("@container toi (width < 640px){.toi-main .toi{display:none}}");
    expect(css).toContain("prefers-reduced-motion:reduce");
  });

  it("turns overlay presets into gradients and omits the layer when disabled", () => {
    expect(overlayBackground(applyOverlayPreset("none"))).toBeNull();
    expect(overlayBackground(applyOverlayPreset("balanced"))).toBe("linear-gradient(rgba(0,0,0,0.4),rgba(0,0,0,0.4))");
    expect(overlayBackground(applyOverlayPreset("left_gradient"))).toBe("linear-gradient(90deg,rgba(0,0,0,0.75) 0%,rgba(0,0,0,0) 70%)");
    const radial = applyOverlayPreset("strong");
    radial.type = "radial";
    radial.stops = [
      { color: "#000000", opacity: 80, position: 0 },
      { color: "#000000", opacity: 0, position: 100 }
    ];
    expect(overlayBackground(radial)).toContain("radial-gradient(circle at 50% 50%");
  });
});

describe("image helpers", () => {
  it("resizes Cloudinary and Unsplash URLs and leaves others alone", () => {
    expect(optimizeImageUrl("https://res.cloudinary.com/demo/image/upload/v1/shoppilot/a.jpg", 768)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_768/v1/shoppilot/a.jpg"
    );
    expect(optimizeImageUrl("https://res.cloudinary.com/demo/image/upload/w_100,c_fill/v1/a.jpg", 768)).toBe(
      "https://res.cloudinary.com/demo/image/upload/w_100,c_fill/v1/a.jpg"
    );
    expect(optimizeImageUrl("https://images.unsplash.com/photo-1?auto=format&fit=crop&w=1800", 480)).toContain("w=480");
    expect(optimizeImageUrl("https://cdn.example.com/a.jpg", 480)).toBe("https://cdn.example.com/a.jpg");
  });

  it("builds a srcset that never upscales and skips hosts it can't resize", () => {
    const srcset = imageSrcSet({ url: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg", width: 1000, height: 500 });
    expect(srcset).toContain("w_480");
    expect(srcset).toContain("w_768");
    expect(srcset).not.toContain("w_1440");
    expect(srcset).toContain(" 1000w");
    expect(imageSrcSet({ url: "https://cdn.example.com/a.jpg", width: 1000, height: 500 })).toBeUndefined();
  });

  it("only allows hosted images or root paths", () => {
    expect(isAllowedImageUrl("https://x.test/a.jpg")).toBe(true);
    expect(isAllowedImageUrl("/uploads/a.jpg")).toBe(true);
    expect(isAllowedImageUrl("data:image/png;base64,AAAA")).toBe(false);
    expect(isAllowedImageUrl("//evil.test/a.jpg")).toBe(false);
  });
});

describe("words for other devices", () => {
  it("cascades desktop -> tablet -> mobile, and a blank box means 'use the words above'", () => {
    let config = createDefaultConfig();
    expect(resolveDeviceCopy(config, "mobile").heading).toBe(config.content.heading);

    config = setDeviceCopy(config, "mobile", "heading", "Summer Edit");
    expect(resolveDeviceCopy(config, "mobile").heading).toBe("Summer Edit");
    expect(resolveDeviceCopy(config, "tablet").heading).toBe(config.content.heading);
    expect(resolveDeviceCopy(config, "desktop").heading).toBe(config.content.heading);
    expect(copySource(config, "mobile", "heading")).toBe("own");

    // Tablet's words flow down to mobile until mobile writes its own.
    config = setDeviceCopy(config, "tablet", "description", "Short and sweet.");
    expect(resolveDeviceCopy(config, "mobile").description).toBe("Short and sweet.");
    expect(copySource(config, "mobile", "description")).toBe("tablet");
    expect(copyOverrideKeys(config, "tablet")).toEqual(["description"]);

    // Someone clearing the box to retype it has not asked for an empty heading.
    config = setDeviceCopy(config, "mobile", "heading", "   ");
    expect(resolveDeviceCopy(config, "mobile").heading).toBe(config.content.heading);
    expect(isCopyOverridden(config, "mobile", "heading")).toBe(false);

    config = setDeviceCopy(config, "mobile", "heading", "Summer Edit");
    config = clearDeviceCopy(config, "mobile", "heading");
    expect(resolveDeviceCopy(config, "mobile").heading).toBe(config.content.heading);
  });

  it("writes desktop words to the fields they have always lived in", () => {
    let config = createDefaultConfig();
    config = setDeviceCopy(config, "desktop", "heading", "New heading");
    config = setDeviceCopy(config, "desktop", "highlight", "2026");
    config = setDeviceCopy(config, "desktop", "description", "New text");
    config = setDeviceCopy(config, "desktop", "primaryLabel", "Buy");
    config = setDeviceCopy(config, "desktop", "secondaryLabel", "Browse");
    expect(config.content).toMatchObject({ heading: "New heading", highlight: "2026", description: "New text" });
    expect(config.buttons.primary.label).toBe("Buy");
    expect(config.buttons.secondary.label).toBe("Browse");
    expect(config.copy).toEqual({ tablet: {}, mobile: {} });
  });

  it("is accepted by the API, kept by normalizeConfig, and drops blank values", () => {
    let config = createDefaultConfig();
    config = setDeviceCopy(config, "mobile", "heading", "Summer Edit");
    config = setDeviceCopy(config, "mobile", "primaryLabel", "Shop");
    config = setDeviceCopy(config, "tablet", "highlight", "");
    expect(heroConfigSchema.safeParse(config).success).toBe(true);

    const read = normalizeConfig(config);
    expect(read.copy.mobile).toEqual({ heading: "Summer Edit", primaryLabel: "Shop" });
    expect(read.copy.tablet).toEqual({});
    expect(heroConfigSchema.safeParse(read).success).toBe(true);
  });

  it("rejects html and unknown keys in per-device words", () => {
    const html = createDefaultConfig();
    html.copy.mobile = { heading: "Hi <b>there</b>" };
    expect(heroConfigSchema.safeParse(html).success).toBe(false);

    const unknown = createDefaultConfig() as unknown as { copy: { mobile: Record<string, string> } };
    unknown.copy.mobile = { sneaky: "x" };
    expect(heroConfigSchema.safeParse(unknown).success).toBe(false);
  });

  it("hands every phone word back with 'reset all'", () => {
    let config = setDeviceCopy(createDefaultConfig(), "mobile", "heading", "Summer Edit");
    config = setDeviceValue(config, "mobile", "headingSize", 30);
    config = clearAllOverrides(config, "mobile");
    expect(config.copy.mobile).toEqual({});
    expect(config.responsive.mobile).toEqual({});
  });

  it("carries the classic hero's mobile words over as the phone's own", () => {
    const config = configFromLegacyHero({
      title: "Discover Elegant Fashion for Every Occasion",
      subtitle: "A long supporting sentence about the collection.",
      useMobileContent: true,
      mobileTitle: "Elegant Fashion",
      mobileSubtitle: "",
      mobilePrimaryButtonText: "Shop"
    });
    expect(config.copy.mobile).toEqual({ heading: "Elegant Fashion", primaryLabel: "Shop" });
    expect(resolveDeviceCopy(config, "mobile").description).toBe("A long supporting sentence about the collection.");

    const off = configFromLegacyHero({ title: "A", useMobileContent: false, mobileTitle: "B" });
    expect(off.copy.mobile).toEqual({});
  });

  it("survives a style preset: what the merchant wrote is never restyled away", () => {
    const config = setDeviceCopy(createDefaultConfig(), "mobile", "heading", "Summer Edit");
    config.responsive.base.showHighlight = false;
    for (const preset of heroStylePresets) {
      const styled = preset.apply(config);
      expect(styled.copy.mobile).toEqual({ heading: "Summer Edit" });
      expect(styled.responsive.base.showHighlight).toBe(false);
    }
  });
});

describe("schema version 2", () => {
  it("API and shared agree on the current version", () => {
    expect(apiSchemaVersion).toBe(sharedSchemaVersion);
    expect(createDefaultConfig().schemaVersion).toBe(sharedSchemaVersion);
  });

  it("still accepts, and can still publish, a version 1 config saved before words per device existed", () => {
    const old = cloneConfig(createDefaultConfig()) as unknown as Record<string, unknown> & { responsive: { base: Record<string, unknown> } };
    old.schemaVersion = 1;
    delete old.copy;
    delete old.responsive.base.showHighlight;

    const parsed = heroConfigSchema.safeParse(old);
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.copy).toEqual({ tablet: {}, mobile: {} });
    expect(parsed.success && parsed.data.responsive.base.showHighlight).toBe(true);
    expect(publishableConfigSchema.safeParse(old).success).toBe(true);

    const read = normalizeConfig(old);
    expect(read.schemaVersion).toBe(sharedSchemaVersion);
    expect(read.copy).toEqual({ tablet: {}, mobile: {} });
  });

  it("rejects a version this code has never heard of", () => {
    const future = { ...createDefaultConfig(), schemaVersion: 99 };
    expect(heroConfigSchema.safeParse(future).success).toBe(false);
  });
});

describe("line breaks and paragraphs", () => {
  it("keeps the breaks a merchant types and caps runs of blank lines", () => {
    const config = normalizeConfig({ content: { heading: "NEW\r\n\r\n\r\nSEASON", description: "One\r\n\r\n\r\n\r\nTwo\nThree" } });
    expect(config.content.heading).toBe("NEW\nSEASON");
    expect(config.content.description).toBe("One\n\nTwo\nThree");
  });

  it("tells the stylesheet to show them (this was the 'Enter does nothing' bug)", () => {
    const css = buildHeroCss(createDefaultConfig());
    expect(css).toMatch(/\.toi__heading\{[^}]*white-space:pre-line/);
    expect(css).toMatch(/\.toi__desc\{[^}]*white-space:pre-line/);
  });
});

describe("highlight visibility and per-device words in the stylesheet", () => {
  it("hides the highlighted words on the device they are switched off for, and only there", () => {
    const css = buildHeroCss(setDeviceValue(createDefaultConfig(), "mobile", "showHighlight", false));
    const mobileBlock = css.slice(css.indexOf("@container toi (width < 640px){.toi-main"));
    expect(mobileBlock).toContain(".toi__hl{display:none}");
    expect(css.slice(0, css.indexOf("@container toi (width < 1024px){.toi-main"))).toMatch(/\.toi-main \.toi__hl\{display:block\}/);
  });

  it("follows the highlight placement the merchant chose", () => {
    const inline = createDefaultConfig();
    inline.content.highlightPlacement = "inline";
    expect(buildHeroCss(inline)).toMatch(/\.toi-main \.toi__hl\{display:inline\}/);
  });

  it("shows exactly one set of words per container width", () => {
    const css = buildHeroCss(createDefaultConfig());
    expect(css).toContain(".toi__v{display:contents}.toi__v--t,.toi__v--m{display:none}");
    expect(css).toContain("@container toi (width < 1024px){.toi__v--d{display:none}.toi__v--t{display:contents}}");
    expect(css).toContain("@container toi (width < 640px){.toi__v--t{display:none}.toi__v--m{display:contents}}");
  });
});

describe("saved looks", () => {
  it("round-trips a tuned design onto different words without touching them", async () => {
    const { applyLook, extractLook } = await import("../../../../packages/shared/src/heroTextOverImage/presets");
    const tuned = createDefaultConfig();
    tuned.typography.fontFamily = "bodoni";
    tuned.typography.headingItalic = true;
    tuned.promo.badge.background = "#00aa55";
    tuned.promo.badge.text = "TUNED BADGE TEXT";
    tuned.responsive.base.headingSize = 91;
    tuned.buttons.primary.label = "Tuned label";
    const look = extractLook(tuned);

    const other = createDefaultConfig();
    other.content.heading = "Another campaign";
    other.buttons.primary.label = "Go";
    other.promo.badge.text = "NEW";
    const applied = applyLook(other, JSON.parse(JSON.stringify(look)));

    expect(applied.typography.fontFamily).toBe("bodoni");
    expect(applied.typography.headingItalic).toBe(true);
    expect(applied.promo.badge.background).toBe("#00aa55");
    expect(applied.responsive.base.headingSize).toBe(91);
    // Words stay the receiving hero's own.
    expect(applied.content.heading).toBe("Another campaign");
    expect(applied.buttons.primary.label).toBe("Go");
    expect(applied.promo.badge.text).toBe("NEW");
    expect(heroConfigSchema.safeParse(applied).success).toBe(true);
    expect(normalizeConfig(applied)).toEqual(applied);
  });
});
