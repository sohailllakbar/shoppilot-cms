import { describe, expect, it } from "vitest";
import { buildSetupSteps, isLocalAddress, noFaults, type SetupFacts } from "./setup-steps.js";

const ready: SetupFacts = {
  faults: noFaults,
  sampleProducts: 0,
  emptyShelves: { names: [], href: "/categories" },
  hasSellableProduct: true,
  isTakingOrders: true,
  hasCategory: true,
  hasCoupon: true,
  hasOrder: true,
  hasOwnName: true,
  placeholderEmails: [],
  hasPhone: true,
  hasLogo: true,
  hasOwnDescription: true,
  hasPaymentMethod: true,
  canSendEmail: true,
  emailLinksWork: true,
  wrongDeliveryMessage: "",
  tooBigOffer: { text: "", href: "" },
  biggestDiscount: 20
};
const open = (facts: Partial<SetupFacts>) => buildSetupSteps({ ...ready, ...facts }).filter((step) => !step.done);

describe("buildSetupSteps", () => {
  it("has nothing left for a finished store", () => {
    expect(open({})).toEqual([]);
  });

  it("requires what would mislead customers or lose orders, and only suggests the rest", () => {
    const required = open({ isTakingOrders: false, hasSellableProduct: false, hasOwnName: false, placeholderEmails: ["support@example.com"], hasPaymentMethod: false, canSendEmail: false, wrongDeliveryMessage: "Free delivery over Rs. 3000", tooBigOffer: { text: "Up to 40% off", href: "/announcement-bar" }, sampleProducts: 12 });
    expect(required).toHaveLength(9);
    expect(required.every((step) => step.required)).toBe(true);
    const optional = open({ hasLogo: false, hasPhone: false, hasOwnDescription: false, hasCategory: false, hasCoupon: false, hasOrder: false, emptyShelves: { names: ["Rings"], href: "/categories" } });
    expect(optional).toHaveLength(7);
    expect(optional.some((step) => step.required)).toBe(false);
  });

  it("names the exact problem", () => {
    expect(open({ placeholderEmails: ["support@example.com"] })[0]?.description).toContain("support@example.com");
    expect(open({ placeholderEmails: ["support@example.com", "hello@example.com"] })[0]?.description).toContain("support@example.com and hello@example.com are only samples");
    expect(open({ placeholderEmails: [""] })[0]?.description).toBe("Without one, customers cannot write to you, and you get no email about a new order.");
    expect(open({ wrongDeliveryMessage: "Free delivery over Rs. 3000" })[0]?.description).toContain("Free delivery over Rs. 3000");
    expect(open({ tooBigOffer: { text: "Up to 40% off", href: "/announcement-bar" } })[0]).toMatchObject({ href: "/announcement-bar", description: 'Your store says "Up to 40% off", but the biggest discount is 20%.' });
    expect(open({ canSendEmail: false, emailLinksWork: false })[0]?.label).toBe("Set up order emails");
    expect(open({ sampleProducts: 1 })[0]?.description).toContain("1 sample shows");
    expect(open({ sampleProducts: 14, isTakingOrders: false })[1]?.description).toContain("When the samples are gone");
    const shelves = (...names: string[]) => open({ emptyShelves: { names, href: "/categories" } })[0]?.description;
    expect(shelves("Rings")).toBe("Shoppers find nothing in Rings. Put products in, or hide it.");
    expect(shelves("Rings", "Sets")).toContain("in Rings and Sets. Put products in, or hide them.");
    expect(shelves("A", "B", "C", "D", "E", "F")).toContain("in A, B, C and 3 more.");
    expect(open({ emailLinksWork: false })[0]?.label).toBe("Fix the links in your emails");
  });

  it("says what an owner does not notice any more, and where to change it", () => {
    const fault = (faults: Partial<SetupFacts["faults"]>) => open({ faults: { ...noFaults, ...faults } })[0];
    const link = { name: "Eid", path: "/collections/eid", place: "your menu", href: "/navigation" };
    expect(fault({ deadLinks: [link] })).toMatchObject({ required: true, href: "/navigation", description: "“Eid” in your menu leads to a page that does not exist (/collections/eid)." });
    expect(fault({ deadLinks: [link, link] })?.description).toMatch(/One more link does the same\.$/);
    expect(fault({ deadLinks: [{ ...link, name: "" }, link, link] })?.description).toMatch(/^A link in your menu .* 2 more links do the same\.$/);
    const design = { also: { label: "Or put on a ready-made design", href: "/website-builder/designs" } };
    expect(fault({ forgotten: { text: "Lorem ipsum.", place: "Your large picture", href: "/website-builder/pages/home/sections/hero" } })).toMatchObject({ required: true, description: "Your large picture says “Lorem ipsum”. Shoppers can read it.", ...design });
    expect(fault({ forgotten: { text: "Dummy text", place: "Your product “Bag”", href: "/products/1" } })?.also).toBeUndefined();
    expect(fault({ doubleRow: { title: "New Arrivals", times: 3 } })).toMatchObject({ required: false, description: "“New Arrivals” stands 3 times on your home page and shows the same each time.", ...design });
    expect(fault({ doubleRow: { title: "", times: 2 } })?.description).toBe("One part stands twice on your home page and shows the same each time.");
    expect(fault({ withoutPhoto: { names: ["Bag"], href: "/products/1" } })?.description).toBe("Bag has no photo. Hardly anybody buys what they cannot see.");
    expect(fault({ samePhoto: { names: ["Bag", "Belt", "Hat"], href: "/products/1" } })).toMatchObject({ required: false, href: "/products/1", description: "Bag, Belt and Hat show the same photo. Shoppers think it is a mistake." });
  });
});

describe("isLocalAddress", () => {
  it("spots addresses customers cannot open", () => {
    expect(["http://localhost:3000", "http://127.0.0.1", "http://{slug}.localhost:3000/"].every(isLocalAddress)).toBe(true);
    expect(["https://shop.example.pk", "https://{slug}.shops.pk", "https://localhost-shoes.com"].some(isLocalAddress)).toBe(false);
  });
});
