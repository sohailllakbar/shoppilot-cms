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
const adminPaths = readdirSync(adminFolder, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file))
  .flatMap((file) => [...readFileSync(join(adminFolder, file), "utf8").matchAll(/["'`](\/api\/[a-z0-9/-]+)(?=["'`?])/gi)].map((match) => match[1]!.replace(/\/$/, "")));

type Layer = { route?: { path: string; methods: Record<string, boolean>; stack: { handle: unknown }[] } };

const routers: Array<[string, Router]> = [
  ["/api/reviews", (await import("./review.routes.js")).reviewRoutes],
  ["/api/tax", (await import("./tax.routes.js")).taxRoutes],
  ["/api/shipping", (await import("./shipping.routes.js")).shippingRoutes],
  ["/api/banners", (await import("./banner.routes.js")).bannerRoutes],
  ["/api/faqs", (await import("./faq.routes.js")).faqRoutes],
  ["/api/navigation", (await import("./navigation.routes.js")).navigationRoutes],
  ["/api/page-sections", (await import("./pageSection.routes.js")).pageSectionRoutes]
];

describe("addresses the admin reads", () => {
  it("finds the admin's addresses", () => {
    expect(adminPaths).toContain("/api/reviews/testimonials");
  });

  it.each(routers)("%s knows the shop of the signed-in person", (base, router) => {
    const blind = (router.stack as unknown as Layer[])
      .filter((layer) => layer.route?.methods.get && !layer.route.stack.some(({ handle }) => handle === authenticate || handle === optionalAuthenticate))
      .map((layer) => `${base}${layer.route!.path}`.replace(/\/$/, ""));
    expect(blind.filter((path) => adminPaths.includes(path))).toEqual([]);
  });
});
