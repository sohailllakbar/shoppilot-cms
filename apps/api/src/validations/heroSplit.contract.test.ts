import { describe, expect, it } from "vitest";
import { setCascadeValue } from "../../../../packages/shared/src/heroCore/cascade";
import { clearCopyOverride, resolveCopy, setCopyOverride } from "../../../../packages/shared/src/heroCore/words";
import {
  isWordsCopyOverridden,
  resetWordsCopy,
  resolveWordsCopy,
  setWordsCopy,
  wordsBaseCopy,
  wordsCopySource
} from "../../../../packages/shared/src/heroSplit/copy";
import { buildSplitCss, safeSplitScope } from "../../../../packages/shared/src/heroSplit/css";
import { cloneSplitConfig, createDefaultPhotoPanel, createDefaultSplitConfig, createDefaultWordsPanel } from "../../../../packages/shared/src/heroSplit/defaults";
import { configFromLegacySplit } from "../../../../packages/shared/src/heroSplit/legacy";
import { normalizeSplitConfig, splitPublishProblems } from "../../../../packages/shared/src/heroSplit/normalize";
import { splitColumns, splitPanelFraction } from "../../../../packages/shared/src/heroSplit/options";
import {
  findPanel,
  isPhotoPanel,
  isWordsPanel,
  photoSide,
  photoValues,
  rowValues,
  swapPanelOrder,
  updatePanel,
  wordsValues
} from "../../../../packages/shared/src/heroSplit/panels";
import {
  SPLIT_SCHEMA_VERSION as sharedSchemaVersion,
  type SplitConfig,
  type SplitPhotoPanel,
  type SplitWordsPanel
} from "../../../../packages/shared/src/heroSplit/types";
import { publishableSplitSchema, splitConfigSchema, SPLIT_SCHEMA_VERSION as apiSchemaVersion } from "./heroSplit.validation.js";

/**
 * The seam between two codebases that cannot import each other: the shared
 * Split model the admin and storefront use, and the API's own zod schema. If
 * someone adds a field to one and forgets the other, these fail. (Excluded from
 * `tsc` because it reaches outside `src` on purpose; vitest resolves the imports.)
 */

const photo = (config: SplitConfig) => config.panels.find(isPhotoPanel) as SplitPhotoPanel;
const words = (config: SplitConfig) => config.panels.find(isWordsPanel) as SplitWordsPanel;

const withPhoto = (config: SplitConfig): SplitConfig => {
  const next = cloneSplitConfig(config);
  photo(next).images.desktop = { url: "https://res.cloudinary.com/demo/image/upload/v1/shoppilot/stores/a/uploads/a.jpg", width: 2400, height: 1200 };
  photo(next).images.mobile = { url: "https://res.cloudinary.com/demo/image/upload/v1/shoppilot/stores/a/uploads/m.jpg", width: 900, height: 1200 };
  return next;
};

/** Photo | Words | Photo, with a second photo that has its own id. */
const threePanels = (): SplitConfig => {
  const config = withPhoto(createDefaultSplitConfig());
  config.panels = [config.panels[0]!, config.panels[1]!, { ...createDefaultPhotoPanel("photo-2"), images: { desktop: { url: "/uploads/b.jpg", width: 1000, height: 1000 }, tablet: null, mobile: null } }];
  return config;
};

describe("split model <-> API schema contract", () => {
  it("accepts the default config unchanged, and reads it back unchanged", () => {
    const defaults = createDefaultSplitConfig();
    const parsed = splitConfigSchema.safeParse(defaults);
    expect(parsed.success, parsed.success ? "" : JSON.stringify(parsed.error.issues)).toBe(true);
    expect(parsed.success && parsed.data).toEqual(defaults);
    expect(normalizeSplitConfig(defaults)).toEqual(defaults);
  });

  it("starts from the default for anything that is not a split", () => {
    expect(normalizeSplitConfig({})).toEqual(createDefaultSplitConfig());
    expect(normalizeSplitConfig(null)).toEqual(createDefaultSplitConfig());
    expect(normalizeSplitConfig("nope")).toEqual(createDefaultSplitConfig());
  });

  it("agrees on the current schema version", () => {
    expect(apiSchemaVersion).toBe(sharedSchemaVersion);
    expect(createDefaultSplitConfig().schemaVersion).toBe(sharedSchemaVersion);
    expect(splitConfigSchema.safeParse({ ...createDefaultSplitConfig(), schemaVersion: 99 }).success).toBe(false);
  });

  it("accepts every arrangement of panels the model allows", () => {
    const swapped = swapPanelOrder(withPhoto(createDefaultSplitConfig()));
    const twoPhotos = withPhoto(createDefaultSplitConfig());
    twoPhotos.panels = [photo(twoPhotos), { ...createDefaultPhotoPanel("photo-2") }];

    for (const config of [swapped, twoPhotos, threePanels()]) {
      const parsed = splitConfigSchema.safeParse(config);
      expect(parsed.success, parsed.success ? "" : JSON.stringify(parsed.error.issues)).toBe(true);
      expect(normalizeSplitConfig(config)).toEqual(config);
    }
  });

  it("accepts a config migrated from the classic Split fields", () => {
    const config = configFromLegacySplit({
      title: "Summer Edit",
      subtitle: "Light fabrics",
      eyebrowText: "New",
      sideImage: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg",
      sideImagePosition: "left",
      textAlign: "center",
      primaryButtonText: "Shop",
      primaryButtonLink: "/products/silk-dress",
      secondaryButtonLink: "/collections",
      showSecondaryButton: true
    });
    expect(splitConfigSchema.safeParse(config).success).toBe(true);
    expect(config.panels.map((panel) => panel.kind)).toEqual(["photo", "words"]);
    expect(words(config).buttons.primary.link).toMatchObject({ type: "product", value: "silk-dress" });
    expect(words(config).responsive.base).toMatchObject({ align: "center", showSecondaryButton: true });
  });

  it("survives arbitrary junk in normalizeSplitConfig and still produces a valid config", () => {
    const junk: unknown[] = [
      null,
      undefined,
      "<script>alert(1)</script>",
      42,
      [],
      {},
      { panels: "nope", row: "x" },
      { panels: [{ kind: "video" }, { kind: "photo" }, { kind: "words" }, { kind: "photo" }, { kind: "words" }] },
      { panels: [{ kind: "words", id: "Bad Id!", content: { heading: "<img src=x onerror=alert(1)>Hello" } }] },
      {
        panels: [
          {
            kind: "photo",
            id: "same",
            images: { desktop: { url: "data:image/png;base64,AAAA", width: 1, height: 1 }, mobile: { url: "javascript:alert(1)" } },
            fallbackColor: "red; background:url(//evil)",
            responsive: { base: { zoom: 9999 }, mobile: { zoom: "huge", focal: { x: 500 } } }
          },
          {
            kind: "words",
            id: "same",
            buttons: { primary: { link: { type: "custom", value: "javascript:alert(1)" }, radius: -4 } },
            typography: { headingColor: "red", headingWeight: 1234 },
            responsive: { base: { headingSize: 9999, align: "nowhere" }, mobile: { showEyebrow: false } }
          }
        ],
        row: { responsive: { base: { ratio: "99_1", arrangement: "diagonal" } } },
        advanced: { anchorId: "1 bad id", className: "ok-class <b>bad</b>", headingTag: "script" }
      }
    ];

    for (const value of junk) {
      const config = normalizeSplitConfig(value);
      const parsed = splitConfigSchema.safeParse(config);
      expect(parsed.success, JSON.stringify(parsed.success ? "" : parsed.error.issues)).toBe(true);
    }

    const hostile = normalizeSplitConfig(junk[junk.length - 1]);
    expect(hostile.panels.map((panel) => panel.id)).toEqual(["same", "same-2"]);
    expect(photo(hostile).images.desktop).toBeNull();
    expect(photo(hostile).images.mobile).toBeNull();
    expect(photo(hostile).fallbackColor).toBe("#e7e0d6");
    expect(photo(hostile).responsive.base.zoom).toBe(200);
    expect(photo(hostile).responsive.mobile).toEqual({});
    expect(words(hostile).typography.headingColor).toBe("#1c1917");
    expect(words(hostile).responsive.base.headingSize).toBe(140);
    expect(words(hostile).responsive.mobile).toEqual({ showEyebrow: false });
    expect(rowValues(hostile, "desktop")).toMatchObject({ ratio: "50_50", arrangement: "side_by_side" });
    expect(hostile.advanced.headingTag).toBe("h1");
    expect(hostile.advanced.className).toBe("ok-class bad");
  });

  it("limits a split to three panels and falls back to the default when there are fewer than two valid ones", () => {
    const many = { panels: Array.from({ length: 6 }, () => ({ kind: "photo" })) };
    expect(normalizeSplitConfig(many).panels).toHaveLength(3);
    expect(normalizeSplitConfig({ panels: [{ kind: "words" }] }).panels.map((panel) => panel.kind)).toEqual(["photo", "words"]);
  });
});

describe("split API schema rejections", () => {
  const base = () => createDefaultSplitConfig();

  it("rejects unknown keys, too few or too many panels, and repeated panel ids", () => {
    expect(splitConfigSchema.safeParse({ ...base(), extra: 1 }).success).toBe(false);

    const nested = base();
    (words(nested).content as Record<string, unknown>).sneaky = "x";
    expect(splitConfigSchema.safeParse(nested).success).toBe(false);

    const one = base();
    one.panels = [one.panels[0]!];
    expect(splitConfigSchema.safeParse(one).success).toBe(false);

    const four = base();
    four.panels = [...four.panels, createDefaultPhotoPanel("p3"), createDefaultPhotoPanel("p4")];
    expect(splitConfigSchema.safeParse(four).success).toBe(false);

    const repeated = base();
    repeated.panels = [createDefaultPhotoPanel("same"), createDefaultWordsPanel("same")];
    expect(splitConfigSchema.safeParse(repeated).success).toBe(false);

    const badId = base();
    badId.panels = [createDefaultPhotoPanel("Not Valid!"), createDefaultWordsPanel()];
    expect(splitConfigSchema.safeParse(badId).success).toBe(false);
  });

  it("rejects unsafe links, inline images, html in text, bad colours and out-of-range numbers", () => {
    const evilLink = base();
    words(evilLink).buttons.primary.link = { type: "custom", value: "javascript:alert(1)", label: "" };
    expect(splitConfigSchema.safeParse(evilLink).success).toBe(false);

    const inline = base();
    photo(inline).images.desktop = { url: "data:image/png;base64,AAAA", width: 10, height: 10 };
    expect(splitConfigSchema.safeParse(inline).success).toBe(false);

    const html = base();
    words(html).content.heading = "Hello <b>world</b>";
    expect(splitConfigSchema.safeParse(html).success).toBe(false);

    const colour = base();
    words(colour).background.color = "red";
    expect(splitConfigSchema.safeParse(colour).success).toBe(false);

    const range = base();
    words(range).responsive.base.headingSize = 400;
    expect(splitConfigSchema.safeParse(range).success).toBe(false);

    const ratio = base();
    (ratio.row.responsive.base as unknown as Record<string, string>).ratio = "99_1";
    expect(splitConfigSchema.safeParse(ratio).success).toBe(false);
  });

  it("rejects an end date before the start date and a hero hidden on every device", () => {
    const schedule = base();
    schedule.schedule = { alwaysShow: false, startDate: "2026-12-25", endDate: "2026-12-01" };
    expect(splitConfigSchema.safeParse(schedule).success).toBe(false);

    const hidden = base();
    hidden.visibility.devices = { desktop: false, tablet: false, mobile: false };
    expect(splitConfigSchema.safeParse(hidden).success).toBe(false);
  });

  it("lets a draft be half-written but holds a publish to a photo, a heading and working buttons", () => {
    const draft = base();
    words(draft).content.heading = "";
    words(draft).buttons.primary.link = { type: "none", value: "", label: "" };
    expect(splitConfigSchema.safeParse(draft).success).toBe(true);
    expect(publishableSplitSchema.safeParse(draft).success).toBe(false);
    expect(splitPublishProblems(draft)).toEqual(expect.arrayContaining(["Add a photo.", "Add a main heading.", "Main button needs a valid link."]));

    const ready = withPhoto(base());
    expect(publishableSplitSchema.safeParse(ready).success).toBe(true);
    expect(splitPublishProblems(ready)).toEqual([]);

    // The API and the editor give the same verdict, panel by panel.
    const diptych = withPhoto(base());
    diptych.panels = [photo(diptych), { ...createDefaultPhotoPanel("photo-2") }];
    expect(publishableSplitSchema.safeParse(diptych).success).toBe(false);
    expect(splitPublishProblems(diptych)).toEqual(["Add a photo to photo panel 2."]);
  });
});

describe("split panels and per-device values", () => {
  it("resolves row, photo and words values down the desktop -> tablet -> mobile cascade", () => {
    const config = createDefaultSplitConfig();
    expect(rowValues(config, "desktop").arrangement).toBe("side_by_side");
    expect(rowValues(config, "tablet").arrangement).toBe("side_by_side");
    expect(rowValues(config, "mobile").arrangement).toBe("stacked");

    const next = updatePanel(config, "words", (panel) => {
      const wordsPanel = panel as SplitWordsPanel;
      return { ...wordsPanel, responsive: setCascadeValue(wordsPanel.responsive, "tablet", "headingSize", 40) };
    });
    expect(wordsValues(findPanel(next, "words") as SplitWordsPanel, "tablet").headingSize).toBe(40);
    expect(wordsValues(findPanel(next, "words") as SplitWordsPanel, "mobile").headingSize).toBe(40);
    expect(wordsValues(findPanel(next, "words") as SplitWordsPanel, "desktop").headingSize).toBe(52);
    expect(photoValues(photo(next), "mobile").zoom).toBe(100);
  });

  it("knows which side the photo is on, and swaps it", () => {
    const config = createDefaultSplitConfig();
    expect(photoSide(config)).toBe("left");
    const swapped = swapPanelOrder(config);
    expect(photoSide(swapped)).toBe("right");
    expect(swapped.panels.map((panel) => panel.id)).toEqual(["words", "photo"]);
    expect(photoSide({ ...config, panels: [createDefaultWordsPanel("a"), createDefaultWordsPanel("b")] })).toBeNull();
  });

  it("shares the row between panels", () => {
    expect(splitColumns("60_40", 2)).toEqual([60, 40]);
    expect(splitColumns("60_40", 3)).toEqual([1, 1, 1]);
    expect(splitColumns("equal", 2)).toEqual([1, 1]);
    expect(splitPanelFraction("70_30", 2, 0)).toBeCloseTo(0.7);
    expect(splitPanelFraction("equal", 3, 2)).toBeCloseTo(1 / 3);
  });

  it("keeps different words per device on the words panel", () => {
    let panel = createDefaultWordsPanel();
    const base = { heading: panel.content.heading, highlight: "", description: panel.content.description, primaryLabel: "Shop Now", secondaryLabel: "View" };
    panel = { ...panel, copy: setCopyOverride(panel.copy, "mobile", "heading", "Short") };
    expect(resolveCopy(base, panel.copy, "mobile").heading).toBe("Short");
    expect(resolveCopy(base, panel.copy, "tablet").heading).toBe(base.heading);
    expect(splitConfigSchema.safeParse({ ...createDefaultSplitConfig(), panels: [createDefaultPhotoPanel(), panel] }).success).toBe(true);

    panel = { ...panel, copy: clearCopyOverride(panel.copy, "mobile", "heading") };
    expect(resolveCopy(base, panel.copy, "mobile").heading).toBe(base.heading);
  });
});

describe("classic Split conversion", () => {
  it("puts the photo on the side the classic form had it, and carries the words and buttons over", () => {
    const right = configFromLegacySplit({ title: "A", sideImage: "https://x.test/a.jpg", sideImagePosition: "right" });
    expect(right.panels.map((panel) => panel.kind)).toEqual(["words", "photo"]);
    const left = configFromLegacySplit({ title: "A", sideImage: "https://x.test/a.jpg", sideImagePosition: "left" });
    expect(left.panels.map((panel) => panel.kind)).toEqual(["photo", "words"]);
    // The classic default (and the model's) is the photo on the right.
    expect(configFromLegacySplit({}).panels.map((panel) => panel.kind)).toEqual(["words", "photo"]);

    const config = configFromLegacySplit({
      title: "Hello",
      highlightedText: "World",
      subtitle: "Sub",
      textColor: "#112233",
      headingSize: "small",
      subtitleSize: "large",
      imageAlt: "A dress",
      imageFit: "contain",
      imageFocalPoint: "top",
      primaryButtonText: "Go",
      primaryButtonStyle: "outline",
      primaryButtonTextColor: "#ffffff",
      primaryButtonTarget: "new_tab",
      headingTag: "h2",
      deviceVisibility: ["desktop", "mobile"],
      alwaysShow: false,
      startDate: "2026-12-01T00:00:00.000Z",
      endDate: "2026-12-25T23:59:59.000Z"
    });
    expect(words(config).content).toMatchObject({ heading: "Hello", highlight: "World", description: "Sub" });
    expect(words(config).typography.headingColor).toBe("#112233");
    expect(words(config).responsive.base).toMatchObject({ headingSize: 36, descriptionSize: 22 });
    expect(words(config).buttons.primary).toMatchObject({ label: "Go", variant: "outline", newTab: true });
    expect(photo(config)).toMatchObject({ altText: "A dress", fit: "contain" });
    expect(photo(config).responsive.base.focal).toEqual({ x: 50, y: 0 });
    expect(config.advanced.headingTag).toBe("h2");
    expect(config.visibility.devices).toEqual({ desktop: true, tablet: false, mobile: true });
    expect(config.schedule).toEqual({ alwaysShow: false, startDate: "2026-12-01", endDate: "2026-12-25" });
  });

  it("carries the classic mobile words over as the phone's own", () => {
    const config = configFromLegacySplit({ title: "Long heading", useMobileContent: true, mobileTitle: "Short", mobilePrimaryButtonText: "Go" });
    expect(words(config).copy.mobile).toEqual({ heading: "Short", primaryLabel: "Go" });
    expect(configFromLegacySplit({ title: "x", useMobileContent: false, mobileTitle: "Short" }).panels.some((panel) => panel.kind === "words" && panel.copy.mobile.heading)).toBe(false);
  });

  it("does not convert the three classic controls that never reached the website", () => {
    const config = configFromLegacySplit({ title: "A", sideImage: "https://x.test/a.jpg" });
    // Always the dark panel and large corners the live Split actually had.
    expect(words(config).background.color).toBe("#020617");
    expect(words(config).radius).toBe(24);
    expect(config.row.frame.marginTop).toBe(24);
  });
});

describe("generated split stylesheet", () => {
  it("never carries merchant-supplied text and scopes everything to the hero", () => {
    const config = normalizeSplitConfig({
      panels: [
        { kind: "photo", id: "p</style>", altText: "} body{display:none}" },
        { kind: "words", content: { heading: "</style><script>alert(1)</script>", description: "} body{display:none}" } }
      ],
      advanced: { className: "x{}", anchorId: "a</style>" }
    });
    const css = buildSplitCss(config, "weird</style>scope");
    expect(css).not.toContain("alert");
    expect(css).not.toContain("</style");
    expect(css).not.toContain("body{display:none}");
    expect(css).toContain(".spl-weirdstylescope .spl__row");
    expect(safeSplitScope("a b/c")).toBe("spl-abc");
  });

  it("lays two panels side by side and stacks them on a phone, photo first", () => {
    const css = buildSplitCss(createDefaultSplitConfig());
    expect(css).toContain("@container spl (width < 1024px)");
    expect(css).toContain("@container spl (width < 640px)");
    expect(css).toContain(".spl-main .spl__row{grid-template-columns:minmax(0,50fr) minmax(0,50fr);gap:0px;min-height:600px}");

    const mobile = css.slice(css.indexOf("@container spl (width < 640px){.spl-main .spl__row"));
    expect(mobile).toContain("grid-template-columns:minmax(0,1fr)");
    expect(mobile).toContain('[data-panel="photo"]{min-height:min(420px,104cqw)}');
    expect(mobile).toContain('[data-panel="words"]{padding-inline:min(56px,6cqw);padding-block:min(40px,10cqw);order:1}');
  });

  it("can put the words first on a phone", () => {
    const config = createDefaultSplitConfig();
    config.row.responsive = setCascadeValue(config.row.responsive, "mobile", "stackOrder", "words_first");
    const mobile = buildSplitCss(config);
    const block = mobile.slice(mobile.indexOf("@container spl (width < 640px){.spl-main .spl__row"));
    // The photo moves after the words; the words already had order 0, so only the photo's change is restated.
    expect(block).toContain('[data-panel="photo"]{min-height:min(420px,104cqw);order:1}');
    expect(block).toContain('[data-panel="words"]{padding-inline:min(56px,6cqw);padding-block:min(40px,10cqw)}');
  });

  it("shares the row by the chosen ratio, for any number of panels", () => {
    const sixty = createDefaultSplitConfig();
    sixty.row.responsive = setCascadeValue(sixty.row.responsive, "desktop", "ratio", "60_40");
    expect(buildSplitCss(sixty)).toContain("grid-template-columns:minmax(0,60fr) minmax(0,40fr)");

    const three = threePanels();
    expect(buildSplitCss(three)).toContain("grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)");
  });

  it("styles every panel by its own id, including each panel's own buttons", () => {
    const css = buildSplitCss(threePanels());
    expect(css).toContain('.spl-main [data-panel="photo"]{background-color:#e7e0d6');
    expect(css).toContain('.spl-main [data-panel="photo-2"]{background-color:#e7e0d6');
    expect(css).toContain('.spl-main [data-panel="words"] .spl__btn--primary{');
    expect(css).toContain('.spl-main [data-panel="words"] .spl__heading{font-weight:600');
  });

  it("fits inherited sizes to the panel but honours an explicit device value", () => {
    const inherited = buildSplitCss(createDefaultSplitConfig());
    expect(inherited).toContain('[data-panel="words"] .spl__heading{font-size:min(52px,max(28px,4.2cqw))}');
    expect(inherited).toContain('[data-panel="words"] .spl__heading{font-size:min(52px,max(24px,9.6cqw))}');

    const config = createDefaultSplitConfig();
    config.panels = config.panels.map((panel) =>
      isWordsPanel(panel) ? { ...panel, responsive: setCascadeValue(panel.responsive, "mobile", "headingSize", 40) } : panel
    );
    const block = buildSplitCss(config);
    expect(block.slice(block.indexOf("@container spl (width < 640px){.spl-main .spl__row"))).toContain(".spl__heading{font-size:40px}");
  });

  it("uses the measured offset for 'full screen' and the photo's own shape for 'match the photo'", () => {
    const screen = createDefaultSplitConfig();
    screen.row.responsive = setCascadeValue(screen.row.responsive, "desktop", "height", { preset: "screen", custom: 620 });
    expect(buildSplitCss(screen)).toContain("min-height:max(520px,calc(var(--spl-vh,100svh) - var(--spl-offset,0px)))");

    const matched = withPhoto(createDefaultSplitConfig());
    matched.row.responsive = setCascadeValue(matched.row.responsive, "desktop", "height", { preset: "image", custom: 620 });
    const css = buildSplitCss(matched);
    expect(css).toContain('[data-panel="photo"]{min-height:0;aspect-ratio:2400 / 1200;order:0}');
  });

  it("hides the hero per device and respects reduced motion", () => {
    const config = createDefaultSplitConfig();
    config.visibility.devices = { desktop: true, tablet: true, mobile: false };
    const css = buildSplitCss(config);
    expect(css).toContain("@container spl (width < 640px){.spl-main .spl{display:none}}");
    expect(css).toContain("prefers-reduced-motion:reduce");
  });

  it("keeps typed line breaks, shows one set of words per width, and styles panels and photos from the config", () => {
    const config = createDefaultSplitConfig();
    words(config).background.color = "#102030";
    words(config).radius = 8;
    photo(config).fit = "contain";
    const css = buildSplitCss(config);
    expect(css).toMatch(/\.spl__heading\{[^}]*white-space:pre-line/);
    expect(css).toMatch(/\.spl__desc\{[^}]*white-space:pre-line/);
    expect(css).toContain(".spl__v{display:contents}.spl__v--t,.spl__v--m{display:none}");
    expect(css).toContain("@container spl (width < 640px){.spl__v--t{display:none}.spl__v--m{display:contents}}");
    expect(css).toContain('[data-panel="words"]{background-color:#102030;border-radius:8px}');
    expect(css).toContain('[data-panel="photo"] .spl__img{object-fit:contain;filter:none}');
  });
});

describe("words panel copy helpers", () => {
  it("starts every device from the panel's own heading, text and button labels", () => {
    const panel = words(createDefaultSplitConfig());
    expect(wordsBaseCopy(panel)).toEqual({
      heading: panel.content.heading,
      highlight: panel.content.highlight,
      description: panel.content.description,
      primaryLabel: panel.buttons.primary.label,
      secondaryLabel: panel.buttons.secondary.label
    });
    expect(resolveWordsCopy(panel, "mobile")).toEqual(wordsBaseCopy(panel));
  });

  it("writes desktop words to the real fields and other devices to their own layer", () => {
    const panel = words(createDefaultSplitConfig());
    const desktop = setWordsCopy(panel, "desktop", "heading", "Summer");
    expect(desktop.content.heading).toBe("Summer");
    expect(desktop.copy).toEqual(panel.copy);

    const phone = setWordsCopy(desktop, "mobile", "heading", "Summer, short");
    expect(phone.content.heading).toBe("Summer");
    expect(resolveWordsCopy(phone, "mobile").heading).toBe("Summer, short");
    expect(resolveWordsCopy(phone, "tablet").heading).toBe("Summer");
    expect(isWordsCopyOverridden(phone, "mobile", "heading")).toBe(true);
    expect(wordsCopySource(phone, "mobile", "heading")).toBe("own");
    expect(wordsCopySource(phone, "tablet", "heading")).toBe("desktop");
  });

  it("maps button labels onto the buttons", () => {
    const panel = words(createDefaultSplitConfig());
    expect(setWordsCopy(panel, "desktop", "primaryLabel", "Shop").buttons.primary.label).toBe("Shop");
    expect(setWordsCopy(panel, "desktop", "secondaryLabel", "Browse").buttons.secondary.label).toBe("Browse");
  });

  it("does not count a blank box as the device's own words", () => {
    const base = words(createDefaultSplitConfig());
    const panel = setWordsCopy(base, "mobile", "heading", "   ");
    expect(isWordsCopyOverridden(panel, "mobile", "heading")).toBe(false);
    expect(resolveWordsCopy(panel, "mobile").heading).toBe(base.content.heading);
  });

  it("resets a device back to inheriting, and desktop back to the built-in words", () => {
    const base = words(createDefaultSplitConfig());
    const phone = setWordsCopy(base, "mobile", "description", "Short");
    expect(isWordsCopyOverridden(resetWordsCopy(phone, "mobile", "description"), "mobile", "description")).toBe(false);

    const edited = setWordsCopy(base, "desktop", "heading", "Edited");
    expect(resetWordsCopy(edited, "desktop", "heading").content.heading).toBe(base.content.heading);
  });

  it("stays valid for the API when words are written for a device", () => {
    const config = withPhoto(createDefaultSplitConfig());
    const next = updatePanel(config, words(config).id, (panel) => setWordsCopy(panel as SplitWordsPanel, "mobile", "heading", "Short heading"));
    expect(splitConfigSchema.safeParse(next).success).toBe(true);
  });
});
