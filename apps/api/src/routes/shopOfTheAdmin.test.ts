import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Router } from "express";
import { describe, expect, it } from "vitest";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";

/**
 * The admin names its shop only through the sign-in. An address that does not read the sign-in answers
 * for the standard shop instead, so an owner would look at another shop's content.
 */
const adminFolder = join(__dirname, "../../../admin/app");
const adminCode = readdirSync(adminFolder, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => readFileSync(join(adminFolder, file), "utf8"));
const adminPaths = adminCode.flatMap((code) => [...code.matchAll(/["'`](\/api\/[a-z0-9/-]+)(?=["'`?])/gi)].map((match) => match[1]!.replace(/\/$/, "")));
// apiFetch("/api/coupons", { method: "POST" })
const adminChanges = adminCode.flatMap((code) => [...code.matchAll(/["'`](\/api\/[^"'`?]+)[^"'`]*["'`],\s*\{\s*method:\s*"(\w+)"/g)].map((match) => `${match[2]} ${match[1]!.replace(/\$\{[^}]*\}/g, ":id")}`));

type Layer = { route?: { path: string; methods: Record<string, boolean>; stack: { handle: unknown }[] } };

const routers: Array<[string, Router]> = [
  ["/api/coupons", (await import("./coupon.routes.js")).couponRoutes],
  ["/api/reviews", (await import("./review.routes.js")).reviewRoutes],
  ["/api/tax", (await import("./tax.routes.js")).taxRoutes],
  ["/api/shipping", (await import("./shipping.routes.js")).shippingRoutes],
  ["/api/banners", (await import("./banner.routes.js")).bannerRoutes],
  ["/api/faqs", (await import("./faq.routes.js")).faqRoutes],
  ["/api/navigation", (await import("./navigation.routes.js")).navigationRoutes],
  ["/api/page-sections", (await import("./pageSection.routes.js")).pageSectionRoutes]
];

const readsSignIn = (layer: Layer) => layer.route!.stack.some(({ handle }) => handle === authenticate || handle === optionalAuthenticate);
const knowing = routers.flatMap(([base, router]) =>
  (router.stack as unknown as Layer[]).filter((layer) => layer.route && readsSignIn(layer)).flatMap(({ route }) => Object.keys(route!.methods).map((method) => `${method.toUpperCase()} ${base}${route!.path}`))
);

describe("addresses the admin reads", () => {
  it("finds the admin's addresses", () => {
    expect(adminPaths).toContain("/api/reviews/testimonials");
  });

  it.each(routers)("%s knows the shop of the signed-in person", (base, router) => {
    const blind = (router.stack as unknown as Layer[])
      .filter((layer) => layer.route?.methods.get && !readsSignIn(layer))
      .map((layer) => `${base}${layer.route!.path}`.replace(/\/$/, ""));
    expect(blind.filter((path) => adminPaths.includes(path))).toEqual([]);
  });

  it("changes nothing at an address that is open to everybody", () => {
    const open = readFileSync(new URL("./access.routes.txt", import.meta.url), "utf8")
      .split(/\r?\n/)
      .filter((line) => line.endsWith(" everybody") && !line.startsWith("GET"))
      .map((line) => line.split(/\s+/).slice(0, 2).join(" "));
    expect(open).toContain("POST /api/newsletter/subscribe");
    expect(adminChanges).toContain("POST /api/newsletter/subscribers");
    // Signing in is for people who are not signed in yet.
    expect(adminChanges.filter((address) => open.includes(address) && !knowing.includes(address) && !address.includes(" /api/auth/"))).toEqual([]);
  });
});
