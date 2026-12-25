import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * What the hero service hands out for the layouts that keep a draft and a
 * published copy (Text Over Image, Split). Two rules matter and are checked
 * from both directions here:
 *   - the public response carries a layout's *published* copy only — never its
 *     draft — and only while that layout is the live one;
 *   - the classic editing response carries neither, so the old hero form is
 *     never handed a large document it doesn't understand.
 */

const model = vi.hoisted(() => ({ findOne: vi.fn(), create: vi.fn(), findOneAndUpdate: vi.fn() }));
const getStoreTimeZone = vi.hoisted(() => vi.fn(async () => "UTC"));

vi.mock("../models/heroSection.model.js", () => ({ HeroSectionModel: model }));
vi.mock("./settings.service.js", () => ({ getStoreTimeZone }));

const DRAFT = "DRAFT-ONLY-MARKER";

type Fields = Record<string, unknown>;

/** A hero document with just enough on it for the service to shape. */
const heroDocument = (fields: Fields) => {
  const data: Fields = { pageKey: "home", sectionKey: "hero", isEnabled: true, slides: [], ...fields };
  return { ...data, toObject: () => ({ ...data }) };
};

const pair = (published: unknown) => ({ revision: 3, draft: { marker: DRAFT }, published });

const loadHero = (fields: Fields) => model.findOne.mockResolvedValue(heroDocument(fields));

describe("public hero", () => {
  beforeEach(() => {
    model.findOne.mockReset();
  });

  it("serves a published Split while Split is the live layout", async () => {
    loadHero({ heroStyle: "split_layout", split: pair({ layout: "split" }) });
    const { getPublicHeroSection } = await import("./heroSection.service.js");

    const { hero } = await getPublicHeroSection("home");
    expect(hero).toMatchObject({ heroStyle: "split_layout", split: { layout: "split" } });
  });

  it("never serves the draft, even when one is saved", async () => {
    loadHero({ heroStyle: "split_layout", split: pair({ layout: "split" }), textOverImage: pair({ layout: "toi" }) });
    const { getPublicHeroSection } = await import("./heroSection.service.js");

    expect(JSON.stringify(await getPublicHeroSection("home"))).not.toContain(DRAFT);
  });

  it("serves nothing for a Split that was never published, so the classic fields render as before", async () => {
    const { getPublicHeroSection } = await import("./heroSection.service.js");

    loadHero({ heroStyle: "split_layout", split: { revision: 1, draft: { marker: DRAFT }, published: null } });
    expect((await getPublicHeroSection("home")).hero).toMatchObject({ split: null });

    loadHero({ heroStyle: "split_layout" });
    expect((await getPublicHeroSection("home")).hero).toMatchObject({ split: null });
  });

  it("stops serving a published Split the moment another layout is chosen", async () => {
    loadHero({ heroStyle: "slider", split: pair({ layout: "split" }) });
    const { getPublicHeroSection } = await import("./heroSection.service.js");

    expect((await getPublicHeroSection("home")).hero).toMatchObject({ split: null });
  });

  it("keeps each layout's copy to itself", async () => {
    const { getPublicHeroSection } = await import("./heroSection.service.js");

    loadHero({ heroStyle: "split_layout", split: pair({ layout: "split" }), textOverImage: pair({ layout: "toi" }) });
    expect((await getPublicHeroSection("home")).hero).toMatchObject({ split: { layout: "split" }, textOverImage: null });

    loadHero({ heroStyle: "background_image", split: pair({ layout: "split" }), textOverImage: pair({ layout: "toi" }) });
    expect((await getPublicHeroSection("home")).hero).toMatchObject({ split: null, textOverImage: { layout: "toi" } });
  });

  it("is still hidden when the hero is switched off or outside its dates", async () => {
    const { getPublicHeroSection } = await import("./heroSection.service.js");

    loadHero({ heroStyle: "split_layout", isEnabled: false, split: pair({ layout: "split" }) });
    expect(await getPublicHeroSection("home")).toEqual({ hero: null });

    loadHero({
      heroStyle: "split_layout",
      alwaysShow: false,
      startDate: new Date("2020-01-01T00:00:00Z"),
      endDate: new Date("2020-01-02T00:00:00Z"),
      split: pair({ layout: "split" })
    });
    expect(await getPublicHeroSection("home")).toEqual({ hero: null });
  });
});

describe("classic editing response", () => {
  beforeEach(() => {
    model.findOne.mockReset();
  });

  it("leaves out the draft/published documents of both builder layouts", async () => {
    loadHero({ heroStyle: "split_layout", title: "Summer", split: pair({ layout: "split" }), textOverImage: pair({ layout: "toi" }) });
    const { getHeroSectionForEditing } = await import("./heroSection.service.js");

    const editing = await getHeroSectionForEditing("home");
    expect(editing).toMatchObject({ title: "Summer", heroStyle: "split_layout" });
    expect(editing).not.toHaveProperty("split");
    expect(editing).not.toHaveProperty("textOverImage");
    expect(JSON.stringify(editing)).not.toContain(DRAFT);
  });
});
