import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  cloneSplitConfig,
  createDefaultPhotoPanel,
  createDefaultSplitConfig,
  createDefaultWordsPanel
} from "../../../../packages/shared/src/heroSplit/defaults";
import type { SplitConfig, SplitPhotoPanel, SplitWordsPanel } from "../../../../packages/shared/src/heroSplit/types";
import { createDefaultConfig, cloneConfig } from "../../../../packages/shared/src/heroTextOverImage/defaults";
import type { TextOverImageConfig } from "../../../../packages/shared/src/heroTextOverImage/types";
import { resolveScheduleBoundary } from "../utils/timezone.js";

/**
 * The draft/publish flow every builder-based hero layout shares.
 *
 * The model, the page lookup and the store's time zone are replaced with
 * stand-ins, so what is asserted here is exactly what the service asks the
 * database to do: which document it filters on, what it sets, what it
 * increments, and with which options. Run against the pre-refactor Text Over
 * Image service first, then against the shared engine, this is the proof that
 * pulling the logic out changed nothing — and each new layout is added to the
 * list below to get the same guarantees for free.
 * (Named *.contract.test.ts because it reaches into packages/shared for real
 * configs; tsc skips those files, vitest resolves the imports itself.)
 */

const model = vi.hoisted(() => ({ findOneAndUpdate: vi.fn() }));
const getHeroSection = vi.hoisted(() => vi.fn());
const getStoreTimeZone = vi.hoisted(() => vi.fn(async () => "Asia/Karachi"));

vi.mock("../models/heroSection.model.js", () => ({ HeroSectionModel: model }));
vi.mock("./heroSection.service.js", () => ({ getHeroSection }));
vi.mock("./settings.service.js", () => ({ getStoreTimeZone }));

const photo = { url: "https://res.cloudinary.com/demo/image/upload/v1/shoppilot/uploads/a.jpg", width: 2400, height: 1200 };

/** A text-over-image hero that can go live: it has a heading, a photo, and the default buttons. */
const textOverImagePublishable = (): TextOverImageConfig => {
  const config = cloneConfig(createDefaultConfig());
  config.background.images.desktop = photo;
  config.content.heading = "Summer Edit";
  return config;
};

/** A split that can go live: the default pair with a photo in the photo panel. */
const splitPublishable = (): SplitConfig => {
  const config = cloneSplitConfig(createDefaultSplitConfig());
  (config.panels[0] as SplitPhotoPanel).images.desktop = photo;
  return config;
};

/** The parts of a configuration every layout shares, which is all the generic cases touch. */
type Config = {
  advanced: { ariaLabel: string };
  visibility: { enabled: boolean; devices: { desktop: boolean; tablet: boolean; mobile: boolean } };
  schedule: { alwaysShow: boolean; startDate: string | null; endDate: string | null };
};

type State = {
  draft: unknown;
  published: unknown;
  revision: number;
  hasUnpublishedChanges: boolean;
  liveLayout: string;
  isLive: boolean;
};

// Method syntax on purpose: a layout's functions take its own config type, and
// methods are checked bivariantly, so they can sit behind `unknown` here.
type LayoutApi = {
  stateOf(hero: unknown): State;
  get(pageKey: string): Promise<State>;
  saveDraft(pageKey: string, config: unknown, userId: string, expectedRevision?: number): Promise<State>;
  discardDraft(pageKey: string, userId: string, expectedRevision?: number): Promise<State>;
  publish(pageKey: string, config: unknown, userId: string, expectedRevision?: number): Promise<State>;
  listVersions(pageKey: string): Promise<Array<{ id: string; isCurrent: boolean; config: unknown; publishedAt: Date }>>;
  restoreVersion(pageKey: string, versionId: string, userId: string, expectedRevision?: number): Promise<State>;
};

type LayoutCase = {
  name: string;
  /** The hero document field the layout stores its draft/published pair in. */
  field: string;
  /** The `heroStyle` the layout owns while it is the live layout. */
  heroStyle: string;
  api: () => Promise<LayoutApi>;
  /** A configuration that may go live. */
  publishable: () => Config;
  /** A configuration that is a fine draft but cannot go live yet. */
  unfinished: () => Config;
};

const layouts: LayoutCase[] = [
  {
    name: "Text Over Image",
    field: "textOverImage",
    heroStyle: "background_image",
    api: async () => {
      const service = await import("./heroTextOverImage.service.js");
      return {
        stateOf: service.textOverImageState,
        get: service.getTextOverImage,
        saveDraft: service.saveTextOverImageDraft,
        discardDraft: service.discardTextOverImageDraft,
        publish: service.publishTextOverImage,
        listVersions: service.listTextOverImageVersions,
        restoreVersion: service.restoreTextOverImageVersion
      };
    },
    publishable: textOverImagePublishable,
    // A solid-colour hero is fine to publish; a hero with no heading is not.
    unfinished: () => {
      const config = cloneConfig(createDefaultConfig());
      config.content.heading = "";
      return config;
    }
  },
  {
    name: "Split",
    field: "split",
    heroStyle: "split_layout",
    api: async () => {
      const service = await import("./heroSplit.service.js");
      return {
        stateOf: service.splitState,
        get: service.getSplit,
        saveDraft: service.saveSplitDraft,
        discardDraft: service.discardSplitDraft,
        publish: service.publishSplit,
        listVersions: service.listSplitVersions,
        restoreVersion: service.restoreSplitVersion
      };
    },
    publishable: splitPublishable,
    // A split may be saved as a draft before its photo is chosen, but not published.
    unfinished: () => cloneSplitConfig(createDefaultSplitConfig())
  }
];

/** A hero document as the service reads it. */
const hero = (layout: LayoutCase, stored: Record<string, unknown> = {}, overrides: Record<string, unknown> = {}) => ({
  heroStyle: layout.heroStyle,
  isEnabled: true,
  [layout.field]: { revision: 0, draft: null, published: null, ...stored },
  ...overrides
});

describe.each(layouts)("$name draft and publish", (layout) => {
  const set = (key: string) => `${layout.field}.${key}`;

  beforeEach(() => {
    model.findOneAndUpdate.mockReset();
    getHeroSection.mockReset();
    getStoreTimeZone.mockClear();
    getHeroSection.mockResolvedValue(hero(layout));
    model.findOneAndUpdate.mockImplementation(async () => hero(layout, { revision: 1 }));
  });

  describe("state", () => {
    it("reports an empty hero as having nothing to publish", async () => {
      const { stateOf } = await layout.api();
      expect(stateOf(hero(layout))).toEqual({
        draft: null,
        published: null,
        revision: 0,
        draftSavedAt: null,
        publishedAt: null,
        hasUnpublishedChanges: false,
        liveLayout: layout.heroStyle,
        isLive: false
      });
    });

    it("treats a draft with nothing published as unpublished changes", async () => {
      const { stateOf } = await layout.api();
      expect(stateOf(hero(layout, { draft: layout.publishable() })).hasUnpublishedChanges).toBe(true);
    });

    it("does not call a draft changed just because its keys are in a different order", async () => {
      const { stateOf } = await layout.api();
      const published = layout.publishable();
      const reordered = Object.fromEntries(Object.entries(published).reverse());
      expect(stateOf(hero(layout, { draft: reordered, published })).hasUnpublishedChanges).toBe(false);
    });

    it("sees a real difference between draft and published", async () => {
      const { stateOf } = await layout.api();
      const published = layout.publishable();
      const draft = { ...published, advanced: { ...published.advanced, ariaLabel: "Different" } };
      expect(stateOf(hero(layout, { draft, published })).hasUnpublishedChanges).toBe(true);
    });

    it("is live only while this layout is the live one, is published, and the hero is on", async () => {
      const { stateOf } = await layout.api();
      const published = layout.publishable();
      expect(stateOf(hero(layout, { published })).isLive).toBe(true);
      expect(stateOf(hero(layout, { published }, { heroStyle: "slider" })).isLive).toBe(false);
      expect(stateOf(hero(layout, { published }, { isEnabled: false })).isLive).toBe(false);
      expect(stateOf(hero(layout, { published: null })).isLive).toBe(false);
      expect(stateOf(hero(layout, { published }, { heroStyle: "slider" })).liveLayout).toBe("slider");
    });

    it("treats a hero saved before this layout existed as revision 0", async () => {
      const { stateOf } = await layout.api();
      const bare = { heroStyle: layout.heroStyle, isEnabled: true };
      expect(stateOf(bare)).toMatchObject({ revision: 0, draft: null, published: null, hasUnpublishedChanges: false });
    });

    it("loads through the hero lookup", async () => {
      const { get } = await layout.api();
      getHeroSection.mockResolvedValue(hero(layout, { revision: 4, draft: layout.publishable() }));
      const state = await get("home");
      expect(getHeroSection).toHaveBeenCalledWith("home");
      expect(state.revision).toBe(4);
    });
  });

  describe("saving a draft", () => {
    it("writes only the draft, bumps the revision, and leaves updatedAt alone", async () => {
      const { saveDraft } = await layout.api();
      const config = layout.unfinished();

      await saveDraft("Home", config, "user-1");

      expect(getHeroSection).toHaveBeenCalledWith("home");
      expect(model.findOneAndUpdate).toHaveBeenCalledTimes(1);
      expect(model.findOneAndUpdate).toHaveBeenCalledWith(
        { pageKey: "home", sectionKey: "hero" },
        {
          $set: {
            [set("draft")]: config,
            [set("draftSavedAt")]: expect.any(Date),
            [set("draftSavedBy")]: "user-1"
          },
          $inc: { [set("revision")]: 1 }
        },
        { returnDocument: "after", timestamps: false }
      );
    });

    it("never touches the published copy or the classic fields", async () => {
      const { saveDraft } = await layout.api();
      await saveDraft("home", layout.unfinished(), "user-1");

      const update = model.findOneAndUpdate.mock.calls[0]![1] as { $set: Record<string, unknown> };
      expect(Object.keys(update.$set).sort()).toEqual([set("draft"), set("draftSavedAt"), set("draftSavedBy")].sort());
    });

    it("only saves over the revision the editor loaded", async () => {
      const { saveDraft } = await layout.api();
      await saveDraft("home", layout.unfinished(), "user-1", 3);

      expect(model.findOneAndUpdate.mock.calls[0]![0]).toEqual({
        pageKey: "home",
        sectionKey: "hero",
        $or: [{ [set("revision")]: 3 }]
      });
    });

    it("lets a document saved before revisions existed match revision 0", async () => {
      const { saveDraft } = await layout.api();
      await saveDraft("home", layout.unfinished(), "user-1", 0);

      expect(model.findOneAndUpdate.mock.calls[0]![0]).toEqual({
        pageKey: "home",
        sectionKey: "hero",
        $or: [{ [set("revision")]: 0 }, { [set("revision")]: { $exists: false } }]
      });
    });

    it("answers 409 when another tab saved first", async () => {
      const { saveDraft } = await layout.api();
      model.findOneAndUpdate.mockResolvedValue(null);

      await expect(saveDraft("home", layout.unfinished(), "user-1", 2)).rejects.toMatchObject({
        statusCode: 409,
        message: expect.stringContaining("changed in another tab")
      });
    });

    it("returns the new state", async () => {
      const { saveDraft } = await layout.api();
      model.findOneAndUpdate.mockResolvedValue(hero(layout, { revision: 7, draft: layout.unfinished() }));

      const state = await saveDraft("home", layout.unfinished(), "user-1");
      expect(state).toMatchObject({ revision: 7, hasUnpublishedChanges: true });
    });
  });

  describe("discarding a draft", () => {
    it("puts the draft back to exactly what is live", async () => {
      const { discardDraft } = await layout.api();
      const published = layout.publishable();
      getHeroSection.mockResolvedValue(hero(layout, { revision: 2, draft: layout.unfinished(), published }));

      await discardDraft("home", "user-1", 2);

      expect(model.findOneAndUpdate).toHaveBeenCalledWith(
        { pageKey: "home", sectionKey: "hero", $or: [{ [set("revision")]: 2 }] },
        {
          $set: {
            [set("draft")]: published,
            [set("draftSavedAt")]: expect.any(Date),
            [set("draftSavedBy")]: "user-1"
          },
          $inc: { [set("revision")]: 1 }
        },
        { returnDocument: "after", timestamps: false }
      );
    });

    it("clears the draft when nothing was ever published", async () => {
      const { discardDraft } = await layout.api();
      getHeroSection.mockResolvedValue(hero(layout, { draft: layout.unfinished(), published: null }));

      await discardDraft("home", "user-1");

      const update = model.findOneAndUpdate.mock.calls[0]![1] as { $set: Record<string, unknown> };
      expect(update.$set[set("draft")]).toBeNull();
    });

    it("answers 409 when the revision is stale", async () => {
      const { discardDraft } = await layout.api();
      model.findOneAndUpdate.mockResolvedValue(null);
      await expect(discardDraft("home", "user-1", 9)).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe("publishing", () => {
    it("publishes the config it is given, copies it to the draft, and validates on write", async () => {
      const { publish } = await layout.api();
      const config = layout.publishable();

      await publish("home", config, "user-1", 4);

      expect(model.findOneAndUpdate).toHaveBeenCalledTimes(1);
      const [filter, update, options] = model.findOneAndUpdate.mock.calls[0]!;
      expect(filter).toEqual({ pageKey: "home", sectionKey: "hero", $or: [{ [set("revision")]: 4 }] });
      expect(update.$set).toMatchObject({
        [set("draft")]: config,
        [set("published")]: config,
        [set("draftSavedAt")]: expect.any(Date),
        [set("draftSavedBy")]: "user-1",
        [set("publishedAt")]: expect.any(Date),
        [set("publishedBy")]: "user-1",
        updatedBy: "user-1",
        heroStyle: layout.heroStyle,
        alwaysShow: true,
        startDate: null,
        endDate: null
      });
      expect(update.$inc).toEqual({ [set("revision")]: 1 });
      expect(options).toEqual({ returnDocument: "after", runValidators: true });
    });

    it("makes the layout the live one and mirrors the on/off switches", async () => {
      const { publish } = await layout.api();
      const config = layout.publishable();
      config.visibility = { enabled: false, devices: { desktop: true, tablet: false, mobile: true } };

      await publish("home", config, "user-1");

      const set$ = (model.findOneAndUpdate.mock.calls[0]![1] as { $set: Record<string, unknown> }).$set;
      expect(set$.isEnabled).toBe(false);
      expect(set$.deviceVisibility).toEqual(["desktop", "mobile"]);
    });

    it("publishes the stored draft when no config is sent", async () => {
      const { publish } = await layout.api();
      const draft = layout.publishable();
      getHeroSection.mockResolvedValue(hero(layout, { revision: 5, draft }));

      await publish("home", undefined, "user-1", 5);

      const set$ = (model.findOneAndUpdate.mock.calls[0]![1] as { $set: Record<string, unknown> }).$set;
      expect(set$[set("published")]).toEqual(draft);
    });

    it("refuses to publish when there is no draft", async () => {
      const { publish } = await layout.api();
      await expect(publish("home", undefined, "user-1")).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringContaining("no draft to publish")
      });
      expect(model.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it("refuses a stored draft that is not ready to go live, and says why", async () => {
      const { publish } = await layout.api();
      getHeroSection.mockResolvedValue(hero(layout, { draft: layout.unfinished() }));

      const error = await publish("home", undefined, "user-1").catch((caught: unknown) => caught);
      expect(error).toMatchObject({ statusCode: 400, message: "Validation failed" });
      expect((error as { errors: Array<{ field: string; message: string }> }).errors.length).toBeGreaterThan(0);
      expect(model.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it("answers 409 when the revision is stale", async () => {
      const { publish } = await layout.api();
      model.findOneAndUpdate.mockResolvedValue(null);
      await expect(publish("home", layout.publishable(), "user-1", 1)).rejects.toMatchObject({ statusCode: 409 });
    });

    it("turns a date window into the store's own midnight-to-midnight", async () => {
      const { publish } = await layout.api();
      const config = layout.publishable();
      config.schedule = { alwaysShow: false, startDate: "2026-12-24", endDate: "2026-12-25" };

      await publish("home", config, "user-1");

      const set$ = (model.findOneAndUpdate.mock.calls[0]![1] as { $set: Record<string, unknown> }).$set;
      expect(getStoreTimeZone).toHaveBeenCalled();
      expect(set$.alwaysShow).toBe(false);
      // Asia/Karachi is UTC+5 all year: local midnight on the 24th is 19:00 UTC on the 23rd.
      expect(set$.startDate).toEqual(new Date("2026-12-23T19:00:00.000Z"));
      expect(set$.startDate).toEqual(resolveScheduleBoundary(new Date("2026-12-24T00:00:00Z"), "start", "Asia/Karachi"));
      // …and the end is the last millisecond of the 25th, local time.
      expect(set$.endDate).toEqual(new Date("2026-12-25T18:59:59.999Z"));
    });

    it("does not look up the time zone when the hero always shows", async () => {
      const { publish } = await layout.api();
      await publish("home", layout.publishable(), "user-1");
      expect(getStoreTimeZone).not.toHaveBeenCalled();
    });

    it("treats a half-filled window as always showing", async () => {
      const { publish } = await layout.api();
      const config = layout.publishable();
      config.schedule = { alwaysShow: false, startDate: "2026-12-24", endDate: null };

      await publish("home", config, "user-1");

      const set$ = (model.findOneAndUpdate.mock.calls[0]![1] as { $set: Record<string, unknown> }).$set;
      expect(set$).toMatchObject({ alwaysShow: true, startDate: null, endDate: null });
    });
  });
});

/**
 * What a publish of `config` writes into the hero document's $set. The configs
 * come from the shared model and the services take the API's own zod types; the
 * contract tests are what guarantee those agree, so the call is made untyped.
 */
const mirrorOf = async (publish: (...args: never[]) => Promise<unknown>, config: unknown) => {
  await (publish as (pageKey: string, config: unknown, userId: string) => Promise<unknown>)("home", config, "user-1");
  return (model.findOneAndUpdate.mock.calls[0]![1] as { $set: Record<string, unknown> }).$set;
};

describe("Text Over Image mirror", () => {
  const layout = layouts[0]!;

  beforeEach(() => {
    model.findOneAndUpdate.mockReset();
    getHeroSection.mockReset();
    getHeroSection.mockResolvedValue(hero(layout));
    model.findOneAndUpdate.mockImplementation(async () => hero(layout, { revision: 1 }));
  });

  it("copies the compatible parts into the classic flat fields", async () => {
    const { publishTextOverImage } = await import("./heroTextOverImage.service.js");
    const config = textOverImagePublishable();
    const tablet = { url: "https://res.cloudinary.com/demo/image/upload/v1/shoppilot/uploads/t.jpg", width: 1200, height: 900 };
    config.content = { ...config.content, eyebrow: "New", heading: "Summer Edit", highlight: "Linen", description: "Light fabrics" };
    config.advanced.headingTag = "h3";
    config.background.images.tablet = tablet;
    config.background.altText = "A model in linen";
    config.buttons.primary = { ...config.buttons.primary, label: "Shop", link: { type: "product", value: "linen-dress", label: "" }, newTab: true };
    config.buttons.secondary = { ...config.buttons.secondary, label: "Browse", link: { type: "collection", value: "summer", label: "" } };

    expect(await mirrorOf(publishTextOverImage, config)).toMatchObject({
      heroStyle: "background_image",
      headingTag: "h2",
      eyebrowText: "New",
      title: "Summer Edit",
      highlightedText: "Linen",
      subtitle: "Light fabrics",
      desktopImage: photo.url,
      desktopImageWidth: 2400,
      desktopImageHeight: 1200,
      tabletImage: tablet.url,
      mobileImage: "",
      imageAlt: "A model in linen",
      primaryButtonText: "Shop",
      primaryButtonLink: "/products/linen-dress",
      primaryButtonTarget: "new_tab",
      secondaryButtonText: "Browse",
      secondaryButtonLink: "/collections/summer",
      secondaryButtonTarget: "same_tab"
    });
  });

  it("falls back to the classic default destinations for a button with no usable link", async () => {
    const { publishTextOverImage } = await import("./heroTextOverImage.service.js");
    const config = textOverImagePublishable();
    config.buttons.primary = { ...config.buttons.primary, link: { type: "none", value: "", label: "" } };
    config.buttons.secondary = { ...config.buttons.secondary, link: { type: "none", value: "", label: "" } };

    expect(await mirrorOf(publishTextOverImage, config)).toMatchObject({
      primaryButtonLink: "/products",
      secondaryButtonLink: "/collections"
    });
  });
});

describe("Split mirror", () => {
  const layout = layouts[1]!;

  beforeEach(() => {
    model.findOneAndUpdate.mockReset();
    getHeroSection.mockReset();
    getHeroSection.mockResolvedValue(hero(layout));
    model.findOneAndUpdate.mockImplementation(async () => hero(layout, { revision: 1 }));
  });

  const publishSplit = async (config: SplitConfig) => {
    const service = await import("./heroSplit.service.js");
    return mirrorOf(service.publishSplit, config);
  };

  it("makes Split the live layout and copies the photo and words into the classic fields", async () => {
    const config = splitPublishable();
    const [photoPanel, wordsPanel] = config.panels as [SplitPhotoPanel, SplitWordsPanel];
    photoPanel.altText = "A model in linen";
    photoPanel.fit = "contain";
    wordsPanel.content = { ...wordsPanel.content, eyebrow: "New", heading: "Summer Edit", highlight: "Linen", description: "Light fabrics" };
    wordsPanel.typography.headingColor = "#112233";
    wordsPanel.responsive.base.align = "center";
    wordsPanel.responsive.base.showSecondaryButton = true;
    wordsPanel.buttons.primary = { ...wordsPanel.buttons.primary, label: "Shop", link: { type: "product", value: "linen-dress", label: "" }, newTab: true };
    wordsPanel.buttons.secondary = { ...wordsPanel.buttons.secondary, label: "Browse", link: { type: "collection", value: "summer", label: "" } };

    expect(await publishSplit(config)).toMatchObject({
      heroStyle: "split_layout",
      sideImage: photo.url,
      sideImagePosition: "left",
      imageAlt: "A model in linen",
      imageFit: "contain",
      eyebrowText: "New",
      title: "Summer Edit",
      highlightedText: "Linen",
      subtitle: "Light fabrics",
      textColor: "#112233",
      textAlign: "center",
      showPrimaryButton: true,
      primaryButtonText: "Shop",
      primaryButtonLink: "/products/linen-dress",
      primaryButtonTarget: "new_tab",
      showSecondaryButton: true,
      secondaryButtonText: "Browse",
      secondaryButtonLink: "/collections/summer",
      secondaryButtonTarget: "same_tab"
    });
  });

  it("falls back to the classic default destinations for a button with no usable link", async () => {
    const config = splitPublishable();
    const wordsPanel = config.panels[1] as SplitWordsPanel;
    wordsPanel.buttons.primary = { ...wordsPanel.buttons.primary, link: { type: "none", value: "", label: "" } };
    wordsPanel.buttons.secondary = { ...wordsPanel.buttons.secondary, link: { type: "none", value: "", label: "" } };

    expect(await publishSplit(config)).toMatchObject({ primaryButtonLink: "/products", secondaryButtonLink: "/collections" });
  });

  it("says which side the photo is on from the panel order", async () => {
    const config = splitPublishable();
    config.panels.reverse();
    expect((await publishSplit(config)).sideImagePosition).toBe("right");
  });

  it("maps the third heading level onto the two the classic form has", async () => {
    const config = splitPublishable();
    config.advanced.headingTag = "h3";
    expect((await publishSplit(config)).headingTag).toBe("h2");
  });

  it("never overwrites the classic background photos, which belong to the other layouts", async () => {
    const written = Object.keys(await publishSplit(splitPublishable()));
    for (const key of ["desktopImage", "tabletImage", "mobileImage", "desktopImageWidth", "mobileImageWidth"]) {
      expect(written, key).not.toContain(key);
    }
  });

  it("leaves the classic words alone when the split has no words panel", async () => {
    const left = createDefaultPhotoPanel("left");
    const right = createDefaultPhotoPanel("right");
    left.images.desktop = photo;
    right.images.desktop = photo;
    const config = splitPublishable();
    config.panels = [left, right];

    const written = await publishSplit(config);
    expect(written).toMatchObject({ heroStyle: "split_layout", sideImage: photo.url });
    for (const key of ["title", "subtitle", "eyebrowText", "primaryButtonText", "showPrimaryButton"]) {
      expect(Object.keys(written), key).not.toContain(key);
    }
  });

  it("leaves the classic photo alone when the split has no photo panel", async () => {
    const config = splitPublishable();
    config.panels = [createDefaultWordsPanel("one"), createDefaultWordsPanel("two")];

    const written = await publishSplit(config);
    expect(written).toMatchObject({ heroStyle: "split_layout", title: "Good things, well chosen" });
    for (const key of ["sideImage", "sideImagePosition", "imageAlt", "imageFit"]) {
      expect(Object.keys(written), key).not.toContain(key);
    }
  });

  it("mirrors the first text panel when there are several", async () => {
    const lead = createDefaultPhotoPanel();
    lead.images.desktop = photo;
    const first = createDefaultWordsPanel("first");
    first.content.heading = "Mirrored";
    const second = createDefaultWordsPanel("second");
    second.content.heading = "Ignored";
    const config = splitPublishable();
    config.panels = [lead, first, second];

    expect((await publishSplit(config)).title).toBe("Mirrored");
  });
});

describe.each(layouts)("$name version history", (layout) => {
  const set = (key: string) => `${layout.field}.${key}`;

  beforeEach(() => {
    vi.clearAllMocks();
    model.findOneAndUpdate.mockImplementation(async () => hero(layout));
    getHeroSection.mockResolvedValue(hero(layout));
  });

  const pushOf = () => (model.findOneAndUpdate.mock.calls[0]![1] as { $push: Record<string, { $each: Array<{ config: unknown }>; $slice: number }> }).$push[set("history")]!;

  it("remembers each version it publishes, capped", async () => {
    const { publish } = await layout.api();
    const config = layout.publishable();
    await publish("home", config, "user-1");
    const push = pushOf();
    expect(push.$each).toHaveLength(1);
    expect(push.$each[0]!.config).toEqual(config);
    expect(push.$slice).toBe(-15);
  });

  it("keeps the version it replaces the first time history starts", async () => {
    const { publish } = await layout.api();
    const earlier = layout.publishable();
    getHeroSection.mockResolvedValue(hero(layout, { published: earlier, history: [] }));
    await publish("home", layout.publishable(), "user-1");
    expect(pushOf().$each).toHaveLength(2);
    expect(pushOf().$each[0]!.config).toEqual(earlier);
  });

  it("lists versions newest first and marks the live one", async () => {
    const { listVersions } = await layout.api();
    const old = layout.publishable();
    const live = { ...layout.publishable(), advanced: { ...(layout.publishable() as Config).advanced, ariaLabel: "Live" } };
    getHeroSection.mockResolvedValue(
      hero(layout, {
        published: live,
        history: [
          { _id: { toString: () => "a".repeat(24) }, config: old, publishedAt: new Date("2026-01-01") },
          { _id: { toString: () => "b".repeat(24) }, config: live, publishedAt: new Date("2026-02-01") }
        ]
      })
    );
    const versions = await listVersions("home");
    expect(versions.map((version) => version.id)).toEqual(["b".repeat(24), "a".repeat(24)]);
    expect(versions.map((version) => version.isCurrent)).toEqual([true, false]);
  });

  it("restores a version into the draft only, never the published copy", async () => {
    const { restoreVersion } = await layout.api();
    const old = layout.publishable();
    getHeroSection.mockResolvedValue(hero(layout, { history: [{ _id: { toString: () => "a".repeat(24) }, config: old, publishedAt: new Date() }] }));
    await restoreVersion("home", "a".repeat(24), "user-1", 3);
    const update = model.findOneAndUpdate.mock.calls[0]![1] as { $set: Record<string, unknown>; $inc: Record<string, number> };
    expect(update.$set[set("draft")]).toEqual(old);
    expect(update.$set).not.toHaveProperty(set("published"));
    expect(update.$inc).toEqual({ [set("revision")]: 1 });
  });

  it("answers 404 for a version that is gone and 409 for a stale revision", async () => {
    const { restoreVersion } = await layout.api();
    await expect(restoreVersion("home", "c".repeat(24), "user-1")).rejects.toMatchObject({ statusCode: 404 });
    getHeroSection.mockResolvedValue(hero(layout, { history: [{ _id: { toString: () => "a".repeat(24) }, config: layout.publishable(), publishedAt: new Date() }] }));
    model.findOneAndUpdate.mockResolvedValue(null);
    await expect(restoreVersion("home", "a".repeat(24), "user-1", 1)).rejects.toMatchObject({ statusCode: 409 });
  });
});
