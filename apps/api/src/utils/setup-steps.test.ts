import { describe, expect, it } from "vitest";
import { buildSetupSteps, isLocalAddress, type SetupFacts } from "./setup-steps.js";

const ready: SetupFacts = {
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
    const required = open({ isTakingOrders: false, hasSellableProduct: false, hasOwnName: false, placeholderEmails: ["support@example.com"], hasPaymentMethod: false, canSendEmail: false, wrongDeliveryMessage: "Free delivery over Rs. 3000", tooBigOffer: { text: "Up to 40% off", href: "/announcement-bar" } });
    expect(required).toHaveLength(8);
    expect(required.every((step) => step.required)).toBe(true);
    const optional = open({ hasLogo: false, hasPhone: false, hasOwnDescription: false, hasCategory: false, hasCoupon: false, hasOrder: false });
    expect(optional).toHaveLength(6);
    expect(optional.some((step) => step.required)).toBe(false);
  });

  it("names the exact problem", () => {
    expect(open({ placeholderEmails: ["support@example.com"] })[0]?.description).toContain("support@example.com");
    expect(open({ wrongDeliveryMessage: "Free delivery over Rs. 3000" })[0]?.description).toContain("Free delivery over Rs. 3000");
    expect(open({ tooBigOffer: { text: "Up to 40% off", href: "/announcement-bar" } })[0]).toMatchObject({ href: "/announcement-bar", description: 'Your store says "Up to 40% off", but the biggest discount is 20%.' });
    expect(open({ canSendEmail: false, emailLinksWork: false })[0]?.label).toBe("Set up order emails");
    expect(open({ emailLinksWork: false })[0]?.label).toBe("Fix the links in your emails");
  });
});

describe("isLocalAddress", () => {
  it("spots addresses customers cannot open", () => {
    expect(["http://localhost:3000", "http://127.0.0.1", "http://{slug}.localhost:3000/"].every(isLocalAddress)).toBe(true);
    expect(["https://shop.example.pk", "https://{slug}.shops.pk", "https://localhost-shoes.com"].some(isLocalAddress)).toBe(false);
  });
});
