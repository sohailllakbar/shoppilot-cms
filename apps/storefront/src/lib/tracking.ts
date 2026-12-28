import { readTrackingIds, type TrackingIds, type TrackingSettings } from "@shoppilot/shared";
import { withoutLanguage } from "./language";

/**
 * Tells Meta, TikTok and Google what shoppers do, for owners who advertise there. Nothing is loaded
 * from those companies unless the owner typed an id, and never for a browser that says "do not sell
 * or share my data". They only get products and amounts from us: no names, emails or addresses.
 */
export type TrackedLine = { id: string; name: string; price: number; quantity: number };
export type TrackedMoment =
  | { kind: "view" | "add" | "checkout"; lines: TrackedLine[] }
  | { kind: "order"; lines: TrackedLine[]; orderId: string; total: number; delivery: number; tax: number; coupon?: string | null };

type Call = unknown[];
type TrackedWindow = {
  fbq?: ((...args: Call) => void) & { queue?: Call[]; callMethod?: (...args: Call) => void; loaded?: boolean; version?: string; disablePushState?: boolean };
  _fbq?: unknown;
  ttq?: Record<string, unknown> & Array<unknown>;
  TiktokAnalyticsObject?: string;
  dataLayer?: unknown[];
};
type Reporter = { page: () => void; moment: (moment: TrackedMoment) => void };

const names = {
  meta: { view: "ViewContent", add: "AddToCart", checkout: "InitiateCheckout", order: "Purchase" },
  tiktok: { view: "ViewContent", add: "AddToCart", checkout: "InitiateCheckout", order: "Purchase" },
  google: { view: "view_item", add: "add_to_cart", checkout: "begin_checkout", order: "purchase" }
} as const;

const round = (value: number) => Math.round(value * 100) / 100;
const valueOf = (moment: TrackedMoment) => (moment.kind === "order" ? moment.total : round(moment.lines.reduce((sum, line) => sum + line.price * line.quantity, 0)));

// "product_group" with the product's id: the same id is the group of its sizes in the product list for ads.
const metaDetails = (moment: TrackedMoment, currency: string) => ({
  content_type: "product_group",
  content_ids: [...new Set(moment.lines.map((line) => line.id))],
  contents: moment.lines.map((line) => ({ id: line.id, quantity: line.quantity, item_price: line.price })),
  ...(moment.lines.length === 1 ? { content_name: moment.lines[0]!.name } : {}),
  ...(moment.kind === "checkout" || moment.kind === "order" ? { num_items: moment.lines.reduce((sum, line) => sum + line.quantity, 0) } : {}),
  value: valueOf(moment),
  currency
});

const tiktokDetails = (moment: TrackedMoment, currency: string) => ({
  contents: moment.lines.map((line) => ({ content_id: line.id, content_type: "product_group", content_name: line.name, quantity: line.quantity, price: line.price })),
  value: valueOf(moment),
  currency
});

const googleDetails = (moment: TrackedMoment, currency: string) => ({
  currency,
  value: valueOf(moment),
  items: moment.lines.map((line) => ({ item_id: line.id, item_name: line.name, price: line.price, quantity: line.quantity })),
  ...(moment.kind === "order" ? { transaction_id: moment.orderId, shipping: moment.delivery, tax: moment.tax, ...(moment.coupon ? { coupon: moment.coupon } : {}) } : {})
});

type Tools = { page: TrackedWindow; load: (address: string) => void; currency: string };

const startMeta = (id: string, { page, load, currency }: Tools): Reporter => {
  if (!page.fbq) {
    const fbq: NonNullable<TrackedWindow["fbq"]> = (...args) => (fbq.callMethod ? fbq.callMethod(...args) : void fbq.queue!.push(args));
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = "2.0";
    page.fbq = page._fbq = fbq as never;
    load("https://connect.facebook.net/en_US/fbevents.js");
  }
  const fbq = page.fbq!;
  // We report each page and each moment ourselves. Otherwise it would count pages twice, and read buttons and forms.
  fbq.disablePushState = true;
  fbq("set", "autoConfig", false, id);
  fbq("init", id);
  return {
    page: () => fbq("track", "PageView"),
    moment: (moment) => fbq("track", names.meta[moment.kind], metaDetails(moment, currency), ...(moment.kind === "order" ? [{ eventID: moment.orderId }] : []))
  };
};

const startTiktok = (id: string, { page, load, currency }: Tools): Reporter => {
  if (!page.ttq) {
    page.TiktokAnalyticsObject = "ttq";
    const ttq = [] as unknown as NonNullable<TrackedWindow["ttq"]>;
    const methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];
    for (const method of methods) {
      ttq[method as never] = ((...args: Call) => void ttq.push([method, ...args])) as never;
    }
    const address = "https://analytics.tiktok.com/i18n/pixel/events.js";
    const own = Object.assign([], { _u: address });
    Object.assign(ttq, { methods, _i: { [id]: own }, _t: { [id]: Date.now() }, _o: { [id]: {} } });
    page.ttq = ttq;
    load(`${address}?sdkid=${id}&lib=ttq`);
  }
  // Its own script replaces these methods when it arrives, so they are looked up each time.
  const call = (method: "page" | "track", ...args: Call) => (page.ttq![method] as (...all: Call) => void)(...args);
  return {
    page: () => call("page"),
    moment: (moment) => call("track", names.tiktok[moment.kind], tiktokDetails(moment, currency), ...(moment.kind === "order" ? [{ event_id: moment.orderId }] : []))
  };
};

const startGoogle = (id: string, { page, load, currency }: Tools): Reporter => {
  const layer = (page.dataLayer ??= []);
  // Google only understands the "arguments" of a function here, not a list.
  function gtag(..._args: Call) {
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  }
  gtag("js", new Date());
  gtag("config", id);
  load(`https://www.googletagmanager.com/gtag/js?id=${id}`);
  return {
    // It notices page changes by itself.
    page: () => undefined,
    moment: (moment) => gtag("event", names.google[moment.kind], googleDetails(moment, currency))
  };
};

export const createTracker = () => {
  let reporters: Reporter[] | null = null;
  let isOff = false;
  let lastPage = "";
  let waiting: Array<"page" | TrackedMoment> = [];

  const send = (what: "page" | TrackedMoment) => {
    if (isOff) return;
    if (!reporters) {
      waiting.push(what);
      return;
    }
    for (const reporter of reporters) {
      try {
        if (what === "page") reporter.page();
        else reporter.moment(what);
      } catch {
        // A blocked or broken advertising script must never stop somebody who wants to buy.
      }
    }
  };

  return {
    page: (path: string) => {
      if (path === lastPage) return;
      lastPage = path;
      send("page");
    },
    moment: (moment: TrackedMoment) => {
      if (moment.lines.length) send(moment);
    },
    start: (ids: TrackingIds, tools: Tools) => {
      if (reporters || isOff) return;
      reporters = [
        ...(ids.metaPixelId ? [startMeta(ids.metaPixelId, tools)] : []),
        ...(ids.tiktokPixelId ? [startTiktok(ids.tiktokPixelId, tools)] : []),
        ...(ids.googleAnalyticsId ? [startGoogle(ids.googleAnalyticsId, tools)] : [])
      ];
      const missed = waiting;
      waiting = [];
      missed.forEach(send);
    },
    /** Forgets everything, for a shop without ads and a shopper who said no. */
    stop: () => {
      isOff = true;
      waiting = [];
    }
  };
};

const tracker = createTracker();
export const trackPage = tracker.page;
export const trackMoment = tracker.moment;
export const stopTracking = tracker.stop;

const loadScript = (address: string) => {
  const script = document.createElement("script");
  script.async = true;
  script.src = address;
  document.head.appendChild(script);
};

/** Starts when the page is ready and the browser has a quiet moment, so ads never make the shop slow. */
export const startTracking = (settings: TrackingSettings & { currency?: string }) => {
  const start = () => tracker.start(readTrackingIds(settings), { page: window as unknown as TrackedWindow, load: loadScript, currency: settings.currency?.trim().toUpperCase() || "PKR" });
  const whenQuiet = () => ("requestIdleCallback" in window ? window.requestIdleCallback(start, { timeout: 3000 }) : setTimeout(start, 500));
  if (document.readyState === "complete") whenQuiet();
  else window.addEventListener("load", whenQuiet, { once: true });
};

export const wantsTracking = (settings: TrackingSettings) => Object.values(readTrackingIds(settings)).some(Boolean);

/**
 * The browser itself says no, this is a page inside the admin, or the visit starts with a link for a
 * new password. These companies read the address of the page, and that one has a secret in it.
 */
export const refusesTracking = () => (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true || window.top !== window || withoutLanguage(window.location.pathname).startsWith("/reset-password");
