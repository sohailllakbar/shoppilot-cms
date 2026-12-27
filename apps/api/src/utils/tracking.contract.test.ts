import { describe, expect, it } from "vitest";
import { readTrackingId } from "../../../../packages/shared/src";
import { createTracker, type TrackedMoment } from "../../../storefront/src/lib/tracking";
import { updateSettingsSchema } from "../validations/settings.validation.js";

const meta = "1234567890123456";
const tiktok = "C4ABCDEFGH1234567890";
const google = "G-ABC123DEF4";
const dress = { id: "p1", name: "Dress", price: 1600, quantity: 2 };
const order: TrackedMoment = { kind: "order", lines: [dress, { id: "p2", name: "Bag", price: 99.5, quantity: 1 }], orderId: "o1", total: 3499.5, delivery: 200, tax: 0, coupon: "EID" };

// What the scripts of the ad companies leave on the page; each has its own shape.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Page = Record<string, any>;

const open = () => {
  const page: Page = {};
  const loaded: string[] = [];
  return { page, loaded, tools: { page: page as never, load: (address: string) => void loaded.push(address), currency: "PKR" } };
};
const googleCalls = (page: Page) => (page.dataLayer as ArrayLike<unknown>[]).map((call) => Array.from(call)).filter((call) => call[0] === "event");

describe("the id an owner types", () => {
  it("is found in the code each company gives", () => {
    expect(readTrackingId("metaPixelId", ` ${meta} `)).toBe(meta);
    expect(readTrackingId("metaPixelId", `<script>fbq('init', '${meta}'); fbq('track', 'PageView');</script>`)).toBe(meta);
    expect(readTrackingId("tiktokPixelId", `ttq.load('${tiktok}'); ttq.page();`)).toBe(tiktok);
    expect(readTrackingId("googleAnalyticsId", google.toLowerCase())).toBe(google);
    expect(readTrackingId("googleAnalyticsId", `<script async src="https://www.googletagmanager.com/gtag/js?id=${google}"></script>`)).toBe(google);
  });

  it("is empty for anything else, so no strange text gets into a page", () => {
    for (const text of ["", undefined, "my pixel", "UA-12345-1", "123", `${meta}"><script>alert(1)</script>`]) {
      expect([readTrackingId("metaPixelId", text), readTrackingId("googleAnalyticsId", text)]).toEqual(["", ""]);
    }
  });

  it("is checked by the API too", () => {
    const isAllowed = (body: object) => updateSettingsSchema.safeParse({ body, params: {}, query: {} }).success;
    expect(isAllowed({ metaPixelId: meta, tiktokPixelId: tiktok, googleAnalyticsId: google, askBeforeTracking: true })).toBe(true);
    expect(isAllowed({ metaPixelId: "", tiktokPixelId: "", googleAnalyticsId: "" })).toBe(true);
    expect(isAllowed({ metaPixelId: "1');alert(1)//" })).toBe(false);
    expect(isAllowed({ tiktokPixelId: "abc" })).toBe(false);
    expect(isAllowed({ googleAnalyticsId: "UA-12345-1" })).toBe(false);
  });
});

describe("what the companies are told", () => {
  it("loads nothing without an id", () => {
    const { page, loaded, tools } = open();
    const tracker = createTracker();
    tracker.page("/");
    tracker.start({ metaPixelId: "", tiktokPixelId: "", googleAnalyticsId: "" }, tools);
    tracker.moment(order);
    expect([page, loaded]).toEqual([{}, []]);
  });

  it("tells each company once, also what happened before its script was there", () => {
    const { page, loaded, tools } = open();
    const tracker = createTracker();
    tracker.page("/products/dress");
    tracker.page("/products/dress");
    tracker.moment({ kind: "view", lines: [{ ...dress, quantity: 1 }] });
    tracker.start({ metaPixelId: meta, tiktokPixelId: tiktok, googleAnalyticsId: google }, tools);
    tracker.start({ metaPixelId: meta, tiktokPixelId: tiktok, googleAnalyticsId: google }, tools);
    tracker.moment({ kind: "add", lines: [dress] });
    tracker.moment({ kind: "checkout", lines: [] });
    tracker.moment(order);

    expect(loaded).toEqual(["https://connect.facebook.net/en_US/fbevents.js", `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${tiktok}&lib=ttq`, `https://www.googletagmanager.com/gtag/js?id=${google}`]);

    const metaCalls = page.fbq.queue as unknown[][];
    expect(metaCalls.map((call) => call.slice(0, 2))).toEqual([["set", "autoConfig"], ["init", meta], ["track", "PageView"], ["track", "ViewContent"], ["track", "AddToCart"], ["track", "Purchase"]]);
    expect(metaCalls[4]![2]).toMatchObject({ content_type: "product_group", content_ids: ["p1"], value: 3200, currency: "PKR" });
    expect(metaCalls[5]!.slice(2)).toMatchObject([{ content_ids: ["p1", "p2"], num_items: 3, value: 3499.5 }, { eventID: "o1" }]);

    const tiktokCalls = Array.from(page.ttq as unknown[][]);
    expect(tiktokCalls.map((call) => call.slice(0, 2).filter((part) => typeof part === "string"))).toEqual([["page"], ["track", "ViewContent"], ["track", "AddToCart"], ["track", "Purchase"]]);
    expect(tiktokCalls[3]!.slice(2)).toMatchObject([{ value: 3499.5, currency: "PKR", contents: [{ content_id: "p1", price: 1600, quantity: 2 }, { content_id: "p2" }] }, { event_id: "o1" }]);

    expect(googleCalls(page).map((call: unknown[]) => call[1])).toEqual(["view_item", "add_to_cart", "purchase"]);
    expect(googleCalls(page)[2][2]).toMatchObject({ transaction_id: "o1", value: 3499.5, shipping: 200, coupon: "EID", items: [{ item_id: "p1", item_name: "Dress", price: 1600, quantity: 2 }, { item_id: "p2" }] });
  });

  it("forgets everything after a no, and never breaks the shop", () => {
    const refused = open();
    const silent = createTracker();
    silent.moment(order);
    silent.stop();
    silent.start({ metaPixelId: meta, tiktokPixelId: "", googleAnalyticsId: "" }, refused.tools);
    expect(refused.loaded).toEqual([]);

    const { page, tools } = open();
    const tracker = createTracker();
    tracker.start({ metaPixelId: meta, tiktokPixelId: "", googleAnalyticsId: google }, tools);
    page.fbq.callMethod = () => {
      throw new Error("blocked");
    };
    expect(() => tracker.moment(order)).not.toThrow();
    expect(googleCalls(page)).toHaveLength(1);
  });

  it("never sends who the shopper is", () => {
    const { page, tools } = open();
    const tracker = createTracker();
    tracker.start({ metaPixelId: meta, tiktokPixelId: tiktok, googleAnalyticsId: google }, tools);
    tracker.moment({ ...order, customerName: "Sana", customerPhone: "0300 1234567" } as never);
    expect(JSON.stringify([page.fbq.queue, Array.from(page.ttq), googleCalls(page)])).not.toMatch(/Sana|0300/);
  });
});
