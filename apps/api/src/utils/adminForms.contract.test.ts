import { countries, isHtml, storeType, textBlocks } from "../../../../packages/shared/src";
import { describe, expect, it } from "vitest";
import { findProblem as findPageProblem, formFromPage, starters, unfinished } from "../../../admin/app/pages/pageData";
import { asFact, savedType, withOwn, type OwnQuestion } from "../../../admin/app/products/attributes/ownQuestions";
import { changesIn, findProblem, formFromSettings, placeLink } from "../../../admin/app/settings/settingsData";
import type { StoreSettings } from "../../../admin/app/settings/types";
import { productAttributeFieldTypes } from "../models/productAttribute.model.js";
import { places } from "../shopKits/places.js";
import { updateSettingsSchema } from "../validations/settings.validation.js";

const saved = { storeName: "Noor", currency: "PKR", currencySymbol: "Rs", language: "en", country: "Pakistan", timezone: "Asia/Karachi", deliveryFee: 200, freeDeliveryThreshold: 5000, isStoreActive: true, socialLinks: { whatsapp: "0300 1234567" } } as unknown as StoreSettings;

describe("the settings page", () => {
  it("knows the same countries as a new shop", () => {
    expect(countries).toEqual(places.map(({ country, currency, symbol, timezone }) => ({ name: country, currency, symbol, timezone })));
  });

  it("sends only what was changed", () => {
    const form = formFromSettings(saved);
    expect(changesIn(form, saved)).toEqual({});
    expect(changesIn({ ...form, storeName: " Noor " }, saved)).toEqual({});
    expect(changesIn({ ...form, deliveryFee: "250", isStoreActive: false }, saved)).toEqual({ deliveryFee: 250, isStoreActive: false });
    expect(changesIn({ ...form, freeDeliveryThreshold: "" }, saved)).toEqual({ freeDeliveryThreshold: 0 });
  });

  it("makes a link from the name people know", () => {
    expect(placeLink("instagram", "@noor.studio")).toBe("https://www.instagram.com/noor.studio");
    expect(placeLink("tiktok", "noor")).toBe("https://www.tiktok.com/@noor");
    expect(placeLink("facebook", "facebook.com/noor")).toBe("https://facebook.com/noor");
    expect(placeLink("facebook", "https://facebook.com/noor")).toBe("https://facebook.com/noor");
    expect(placeLink("whatsapp", "0300 1234567")).toBe("0300 1234567");
    expect(placeLink("instagram", " ")).toBe("");
  });

  it("sends nothing that the API refuses", () => {
    const form = { ...formFromSettings(saved), instagram: "@noor", supportEmail: "hello@noor.test", storeType: "jewellery", returnDays: "7", logo: "", ogImage: "" };
    expect(findProblem(form, saved)).toBeNull();
    const { instagram, whatsapp } = changesIn(form, saved).socialLinks as Record<string, string>;
    expect([instagram, whatsapp]).toEqual(["https://www.instagram.com/noor", "0300 1234567"]);
    expect(updateSettingsSchema.safeParse({ body: changesIn(form, saved) }).error).toBeUndefined();
  });

  it("says what is wrong, but not about something nobody touched", () => {
    const form = formFromSettings(saved);
    expect(findProblem({ ...form, storeName: " " }, saved)?.part).toBe("identity");
    expect(findProblem({ ...form, supportEmail: "hello@" }, saved)?.part).toBe("contact");
    expect(findProblem({ ...form, instagram: "my page on insta" }, saved)?.part).toBe("contact");
    expect(findProblem({ ...form, currency: "" }, saved)?.part).toBe("place");
    const old = { ...saved, language: "" };
    expect(findProblem(formFromSettings(old), old)).toBeNull();
  });
});

describe("a question of the owner's own", () => {
  const question = (patch: Partial<OwnQuestion>): OwnQuestion => ({ _id: "1", name: "Sleeve", slug: "sleeve", description: "", type: "select", choices: [{ label: "Long", enabled: true }, { label: "Old", enabled: false }], enabled: true, ...patch });

  it("is asked below those of the kind of shop, and never twice", () => {
    const facts = storeType("clothes").facts;
    expect(withOwn(facts, [question({})]).at(-1)).toEqual({ key: "sleeve", label: "Sleeve", kind: "choice", suggestions: ["Long"] });
    expect(withOwn(facts, [question({ enabled: false })])).toEqual(facts);
    expect(withOwn(facts, [question({ slug: facts[0]!.key })])).toEqual(facts);
  });

  it("is saved as something the API knows, and comes back the same", () => {
    for (const [kind, type] of Object.entries(savedType)) {
      expect(productAttributeFieldTypes).toContain(type);
      expect(asFact(question({ type })).kind).toBe(kind);
    }
  });
});

describe("a page with text", () => {
  it("reads headings, points, steps and quotes", () => {
    expect(textBlocks("## Delivery\nWe send it.\n\n- One\n- Two\n\n1. First\n2) Second\n\n> Lovely\n\nLast\nlines")).toEqual([
      { kind: "heading", text: "Delivery" },
      { kind: "text", text: "We send it." },
      { kind: "list", lines: ["One", "Two"] },
      { kind: "numbers", lines: ["First", "Second"] },
      { kind: "quote", text: "Lovely" },
      { kind: "text", text: "Last\nlines" }
    ]);
    expect(textBlocks(" \n\n ")).toEqual([]);
    // Windows ends its lines differently.
    expect(textBlocks("One\r\n\r\nTwo")).toHaveLength(2);
  });

  it("tells HTML from words", () => {
    expect(isHtml("<p>Hello</p>")).toBe(true);
    expect(isHtml("Sizes < 10 and > 4")).toBe(false);
  });

  it("starts with words that still have gaps, and says which", () => {
    for (const starter of starters) {
      expect(findPageProblem({ ...formFromPage(), title: starter.title, content: starter.content }), starter.title).toBeFalsy();
      expect(textBlocks(starter.content).length, starter.title).toBeGreaterThan(1);
    }
    expect(starters.some(({ content }) => unfinished(content).length)).toBe(true);
    expect(unfinished("We send it in [1 to 2] days.")).toEqual(["[1 to 2]"]);
    expect(unfinished("We send it in 2 days.")).toEqual([]);
  });
});
