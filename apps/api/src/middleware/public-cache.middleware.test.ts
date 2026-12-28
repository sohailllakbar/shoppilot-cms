import express from "express";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { tenantContextStorage } from "../context/tenant-context.js";
import { createPublicCache, sayWhatWasBought } from "./public-cache.middleware.js";

let server: Server | undefined;
afterEach(() => void server?.close());

const start = async () => {
  let reads = 0;
  let time = 0;
  let status = 200;
  let beforeAnswer: (() => Promise<unknown>) | null = null;
  const app = express();
  app.use(createPublicCache(() => time));
  app.use((req, _res, next) => tenantContextStorage.run({ storeId: String(req.headers["x-store-slug"] ?? "main"), role: null, userId: null, isPlatformAdmin: false }, next));
  app.use((req, res) => {
    if (req.method !== "GET") {
      if (req.query.bought) sayWhatWasBought(res, [req.query.bought]);
      return void res.status(status).json({ saved: true });
    }
    reads += 1;
    const read = reads;
    const wait = beforeAnswer;
    beforeAnswer = null;
    void Promise.resolve(wait?.()).then(() => res.status(status).json({ read, products: String(req.query.shows ?? "").split(",") }));
  });
  const running = app.listen(0);
  server = running;
  await new Promise<void>((resolve) => (running.listening ? resolve() : running.once("listening", resolve)));
  const ask = async (path: string, options: { method?: string; slug?: string; token?: string } = {}) => {
    const headers: Record<string, string> = {};
    if (options.slug) headers["x-store-slug"] = options.slug;
    if (options.token) headers.authorization = `Bearer ${options.token}`;
    const response = await fetch(`http://localhost:${(running.address() as AddressInfo).port}${path}`, { method: options.method ?? "GET", headers });
    return ((await response.json()) as { read: number }).read;
  };
  return { ask, wait: (ms: number) => (time += ms), answerWith: (code: number) => (status = code), whileReading: (work: () => Promise<unknown>) => (beforeAnswer = work) };
};

describe("sharing public answers", () => {
  it("reads once a minute for the same address, and separately for each store", async () => {
    const { ask, wait } = await start();
    expect([await ask("/api/settings"), await ask("/api/settings"), await ask("/api/settings", { slug: "b" })]).toEqual([1, 1, 2]);
    expect(await ask("/api/products?page=2")).toBe(3);
    wait(60_000);
    expect(await ask("/api/settings")).toBe(4);
  });

  it("never shares what belongs to one person, or what staff see", async () => {
    const { ask } = await start();
    for (const path of ["/api/cart", "/api/orders", "/api/customers/me", "/api/wishlist", "/api/shipping/zones", "/api/products/6a15e65a9952bb8296e6495e", "/api/products?search=a"]) {
      expect(await ask(path)).not.toBe(await ask(path));
    }
    const shopper = await ask("/api/products");
    expect(await ask("/api/products", { token: "staff" })).not.toBe(shopper);
    expect(await ask("/api/products")).toBe(shopper);
  });

  it("forgets a store's answers when something is saved, and only that store's", async () => {
    const { ask, answerWith } = await start();
    const [a, b] = [await ask("/api/settings", { slug: "a" }), await ask("/api/settings", { slug: "b" })];
    await ask("/api/cart", { method: "POST", slug: "a" });
    answerWith(401);
    await ask("/api/settings", { method: "PATCH", slug: "a" });
    answerWith(200);
    expect(await ask("/api/settings", { slug: "a" })).toBe(a);
    await ask("/api/settings", { method: "PATCH", slug: "a", token: "staff" });
    expect(await ask("/api/settings", { slug: "a" })).not.toBe(a);
    expect(await ask("/api/settings", { slug: "b" })).toBe(b);
  });

  it("forgets the stock when an order is placed", async () => {
    const { ask } = await start();
    const before = await ask("/api/products");
    await ask("/api/checkout", { method: "POST" });
    expect(await ask("/api/products")).not.toBe(before);
  });

  it("keeps what has no stock in it when an order is placed", async () => {
    const { ask } = await start();
    const [settings, page] = [await ask("/api/settings"), await ask("/api/seo/page?path=/products/kurta")];
    await ask("/api/checkout", { method: "POST" });
    expect(await ask("/api/settings")).toBe(settings);
    expect(await ask("/api/seo/page?path=/products/kurta")).not.toBe(page);
  });

  it("forgets only the lists with a product that was bought, and all that count stock", async () => {
    const { ask } = await start();
    const paths = ["/api/products?shows=kurta,ring", "/api/products/slug/kurta?shows=kurta", "/api/products?shows=ring", "/api/products/slug/ring?shows=ring", "/api/products/filters", "/api/products?inStock=true&shows=ring", "/api/offers/sets?shows=ring"];
    const read = async () => {
      const reads: number[] = [];
      for (const path of paths) reads.push(await ask(path));
      return reads;
    };
    const before = await read();
    await ask("/api/checkout?bought=kurta", { method: "POST" });
    const after = await read();
    expect(after.map((answer, index) => answer === before[index])).toEqual([false, false, true, true, false, false, false]);
    // Staff can also put stock back, and then a list may miss a product that it should show again.
    await ask("/api/orders/1/status?shows=ring", { method: "PATCH", token: "staff" });
    expect((await read()).some((answer, index) => answer === after[index])).toBe(false);
  });

  it("does not forget anything for a sum at the checkout", async () => {
    const { ask } = await start();
    const before = await ask("/api/products");
    for (const path of ["/api/checkout/summary", "/api/gift-cards/look", "/api/shipping/calculate", "/api/shipping/check-availability"]) await ask(path, { method: "POST" });
    expect(await ask("/api/products")).toBe(before);
  });

  it("reads once for everybody who asks at the same moment", async () => {
    const { ask, whileReading } = await start();
    let open: () => void = () => undefined;
    whileReading(() => new Promise<void>((resolve) => (open = resolve)));
    const crowd = Array.from({ length: 20 }, () => ask("/api/products"));
    await new Promise((resolve) => setTimeout(resolve, 50));
    open();
    expect(new Set(await Promise.all(crowd))).toEqual(new Set([1]));
  });

  it("does not let anybody wait for an answer from before a change", async () => {
    const { ask, whileReading } = await start();
    let open: () => void = () => undefined;
    whileReading(() => new Promise<void>((resolve) => (open = resolve)));
    const before = ask("/api/products");
    await new Promise((resolve) => setTimeout(resolve, 30));
    await ask("/api/checkout", { method: "POST" });
    expect(await ask("/api/products")).toBe(2);
    open();
    expect(await before).toBe(1);
    expect(await ask("/api/products")).toBe(2);
  });

  it("lets everybody ask for themselves when the first one gets an error", async () => {
    const { ask, answerWith, whileReading } = await start();
    let open: () => void = () => undefined;
    whileReading(() => new Promise<void>((resolve) => (open = resolve)));
    const crowd = Array.from({ length: 4 }, () => ask("/api/products"));
    await new Promise((resolve) => setTimeout(resolve, 50));
    answerWith(500);
    open();
    expect((await Promise.all(crowd)).sort()).toEqual([1, 2, 3, 4]);
  });

  it("does not keep an answer that was read while something was saved, or an error", async () => {
    const { ask, answerWith, whileReading } = await start();
    whileReading(() => ask("/api/products/1", { method: "PATCH" }));
    expect(await ask("/api/products")).not.toBe(await ask("/api/products"));
    answerWith(404);
    expect(await ask("/api/pages/slug/x")).not.toBe(await ask("/api/pages/slug/x"));
  });
});
