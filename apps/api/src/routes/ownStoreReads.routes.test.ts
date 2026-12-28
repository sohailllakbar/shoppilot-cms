import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

/**
 * Public answers that the admin uses too. The admin sends only its sign-in and no store
 * name, so without reading it these routes would answer with the default store's data.
 */
vi.stubEnv("CLIENT_URL", "http://localhost:3000");
vi.stubEnv("JWT_SECRET", "own-store-reads-test-secret");
vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/own-store-reads-test");
vi.stubEnv("DEFAULT_STORE_ID", "665f1a2b3c4d5e6f7a8b9c00");

const ownStoreId = "665f1a2b3c4d5e6f7a8b9c0d";
const owner = { id: "665f1a2b3c4d5e6f7a8b9c11", email: "owner@example.com", role: "store_admin" as const, staffTier: "owner", isActive: true, storeId: ownStoreId };

vi.mock("../models/user.model.js", async (original) => ({
  ...(await original<object>()),
  UserModel: { findById: () => ({ select: () => ({ setOptions: async () => owner }) }) }
}));
vi.mock("../models/store.model.js", () => ({
  StoreModel: { findById: () => ({ select: async () => ({ status: "active" }) }) }
}));

const askedStore = async () => (await import("../context/tenant-context.js")).getTenantContext()?.storeId;
vi.mock("../services/product.service.js", async (original) => ({
  ...(await original<object>()),
  getLiveProductBySlug: async () => ({ store: await askedStore() }),
  getProductFilters: async () => ({ store: await askedStore() })
}));
// The product page also asks for the sets this product is in, and for the articles about it.
vi.mock("../services/offer.service.js", async (original) => ({
  ...(await original<object>()),
  getLiveSets: async () => [{ store: await askedStore() }],
  getOffersOf: async () => []
}));
vi.mock("../services/article.service.js", async (original) => ({
  ...(await original<object>()),
  articlesAbout: async () => []
}));
vi.mock("../services/shipping.service.js", async (original) => ({
  ...(await original<object>()),
  listActiveShippingZones: async () => ({ store: await askedStore() })
}));

vi.mock("../services/seo.service.js", async (original) => ({
  ...(await original<object>()),
  getSeoPage: async () => ({ store: await askedStore() })
}));

let server: Server;
let base = "";
let token = "";

beforeAll(async () => {
  const { tenantContextMiddleware } = await import("../middleware/tenant-context.middleware.js");
  const { productRouter } = await import("./product.routes.js");
  const { shippingRoutes } = await import("./shipping.routes.js");
  const { seoRoutes } = await import("./seo.routes.js");
  token = (await import("../utils/jwt.js")).signAuthToken({ userId: owner.id, role: owner.role, storeId: ownStoreId });

  const app = express();
  app.use(tenantContextMiddleware);
  app.use("/api/products", productRouter);
  app.use("/api/shipping", shippingRoutes);
  app.use("/api/seo", seoRoutes);
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);

afterAll(() => new Promise((done) => server.close(done)));

it.each(["/api/products/slug/lawn-dress", "/api/products/filters", "/api/shipping/zones/active", "/api/seo/page?path=/sale"])("%s answers an owner with their own store", async (path) => {
  const read = async (headers: Record<string, string>) => JSON.stringify(await (await fetch(base + path, { headers })).json());

  expect(await read({ authorization: `Bearer ${token}` })).toContain(ownStoreId);
  expect(await read({})).toContain("665f1a2b3c4d5e6f7a8b9c00");
});
