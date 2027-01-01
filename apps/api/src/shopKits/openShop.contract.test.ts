import { describe, expect, it } from "vitest";
import { contrastRatio } from "../../../../packages/shared/src/heroCore/colors";
import { storeLooks } from "../../../../packages/shared/src/storeLook";
import { openShopSchema } from "../validators/store.validation.js";
import { splitConfigSchema } from "../validations/heroSplit.validation.js";
import { heroConfigSchema } from "../validations/heroTextOverImage.validation.js";
import { shopKits } from "./index.js";
import { kitIn } from "./kitIn.js";
import { places } from "./places.js";
import { heroOf } from "./records.js";
import type { ShopKit } from "./types.js";

const wish = { type: "perfume", look: "soft", primaryColor: "#2f4a3d", secondaryColor: "#e7b79a", name: "Amber House", slug: "amber-house", country: "Pakistan", owner: { name: "Sana Malik", email: "Sana@Example.com" } };
const read = (changes: object) => openShopSchema.safeParse({ body: { ...wish, ...changes } });
const problem = (changes: object) => read(changes).error?.issues[0]?.message;

describe("the wish for a new shop", () => {
  it("needs only the trade, the look, a name, an address, a country and an owner", () => {
    expect(read({}).data?.body).toMatchObject({ plan: "free", activateImmediately: true, phone: "", email: "", owner: { email: "sana@example.com" } });
  });

  it("says in plain words what is wrong", () => {
    expect(problem({ type: "cars" })).toBe("Please choose what the shop sells");
    expect(problem({ look: "" })).toBe("Please choose a look");
    expect(problem({ country: "Atlantis" })).toBe("Please choose a country from the list");
    expect(problem({ email: "hello@" })).toBe("Please check the email address for customers");
    expect(problem({ owner: { name: "", email: "sana@example.com" } })).toBe("Please write the name of the owner");
    expect(problem({ slug: "admin" })).toContain("not free for a store");
  });
});

it("a shop looks right in every look, not only in the one of its trade", () => {
  for (const kit of Object.values(shopKits) as ShopKit[]) {
    for (const look of storeLooks) {
      for (const { name, primary, secondary } of look.pairs) {
        const hero = heroOf({ ...kit, look: look.id as ShopKit["look"], colours: { primary, secondary } });
        const place = `${kit.type} in ${look.name}, ${name}`;
        if (hero.style === "text_over_image") {
          expect(heroConfigSchema.safeParse(hero.config).success, place).toBe(true);
          continue;
        }
        expect(splitConfigSchema.safeParse(hero.config).success, place).toBe(true);
        for (const panel of hero.config.panels) {
          if (panel.kind !== "words") continue;
          const { primary: main } = panel.buttons;
          expect(contrastRatio(main.color, main.background), `${place}: the words on the button`).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(main.background, panel.background.color), `${place}: the button on its ground`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  }
});

it("prices make sense in every country", () => {
  for (const place of places) {
    expect(new Intl.DateTimeFormat("en", { timeZone: place.timezone }).format(), place.country).toBeTruthy();
    for (const kit of Object.values(shopKits)) {
      const prices = kitIn(kit, place).products.map(({ price }) => price);
      expect(prices.every((price) => Number.isInteger(price) && price > 0 && price % place.step === 0), `${kit.type} in ${place.country}`).toBe(true);
      // Free delivery is something to reach, and not out of reach.
      expect(Math.max(...prices) * 2, `${kit.type} in ${place.country}`).toBeGreaterThan(place.freeDeliveryFrom / 2);
      expect(new Set(prices).size, `${kit.type} in ${place.country}`).toBeGreaterThan(4);
    }
  }
  expect(new Set(places.map(({ country }) => country)).size).toBe(places.length);
  expect(kitIn(shopKits.clothes, places[0]!)).toEqual(shopKits.clothes);
});
