import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cloneSplitConfig, createDefaultSplitConfig } from "../../../../packages/shared/src/heroSplit/defaults";
import type { SplitConfig, SplitPhotoPanel, SplitWordsPanel } from "../../../../packages/shared/src/heroSplit/types";
import type { UserRole } from "../models/user.model.js";

/**
 * The Split endpoints as a client meets them: who may call each one, what a
 * request has to look like, and what reaches the service. The service itself
 * is replaced (it has its own tests), and so are the account and store
 * lookups, so nothing here touches a database.
 * (Named *.contract.test.ts because it builds configs from packages/shared;
 * tsc skips those files, vitest resolves the imports itself.)
 */

vi.stubEnv("CLIENT_URL", "http://localhost:3000");
vi.stubEnv("JWT_SECRET", "hero-split-route-test-secret");
vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/hero-split-route-test");

type StaffTier = "owner" | "manager" | "staff" | "viewer";
type FakeAccount = { id: string; email: string; role: UserRole; staffTier: StaffTier | null; isActive: boolean; storeId: string | null };

const accounts = vi.hoisted(() => new Map<string, FakeAccount>());
const service = vi.hoisted(() => ({
  getSplit: vi.fn(),
  saveSplitDraft: vi.fn(),
  publishSplit: vi.fn(),
  discardSplitDraft: vi.fn()
}));
const recordAuditLog = vi.hoisted(() => vi.fn());

vi.mock("../models/user.model.js", () => ({
  staffTiers: ["owner", "manager", "staff", "viewer"],
  UserModel: {
    findById: (id: string) => ({
      select: () => ({ setOptions: async () => accounts.get(id) ?? null })
    })
  }
}));

vi.mock("../models/store.model.js", () => ({
  StoreModel: {
    findById: () => ({ select: async () => ({ status: "active" }) })
  }
}));

vi.mock("../services/audit-log.service.js", () => ({ recordAuditLog }));
vi.mock("../services/heroSplit.service.js", () => service);

const storeId = "665f1a2b3c4d5e6f7a8b9c0d";
const photo = { url: "https://res.cloudinary.com/demo/image/upload/v1/shoppilot/uploads/a.jpg", width: 2400, height: 1200 };
const state = { revision: 1, draft: null, published: null, hasUnpublishedChanges: false, liveLayout: "split_layout", isLive: false };

let server: Server;
let base: string;
let tokenFor: (role: UserRole, staffTier?: StaffTier | null) => string;

beforeAll(async () => {
  const { heroSectionRoutes } = await import("./heroSection.routes.js");
  const { errorMiddleware } = await import("../middleware/error.middleware.js");
  const { signAuthToken } = await import("../utils/jwt.js");

  tokenFor = (role, staffTier = "owner") => {
    const userId = `user-${role}-${staffTier}`;
    accounts.set(userId, { id: userId, email: `${userId}@example.com`, role, staffTier, isActive: true, storeId });
    return signAuthToken({ userId, role, storeId });
  };

  const app = express();
  app.use(express.json());
  app.use("/api/cms", heroSectionRoutes);
  app.use(errorMiddleware);

  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/cms/pages`;
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  for (const fn of Object.values(service)) fn.mockReset().mockResolvedValue(state);
  recordAuditLog.mockReset();
});

const validDraft = () => cloneSplitConfig(createDefaultSplitConfig());
const validPublishable = () => {
  const config = validDraft();
  (config.panels[0] as SplitPhotoPanel).images.desktop = photo;
  return config;
};

type Endpoint = { name: string; method: string; path: string; body?: () => unknown; manage: boolean; call: () => ReturnType<typeof vi.fn> };

const endpoints: Endpoint[] = [
  { name: "read", method: "GET", path: "/home/sections/hero/split", manage: false, call: () => service.getSplit },
  { name: "save draft", method: "PUT", path: "/home/sections/hero/split/draft", body: () => ({ config: validDraft() }), manage: true, call: () => service.saveSplitDraft },
  { name: "publish", method: "POST", path: "/home/sections/hero/split/publish", body: () => ({ config: validPublishable() }), manage: true, call: () => service.publishSplit },
  { name: "discard draft", method: "POST", path: "/home/sections/hero/split/discard-draft", body: () => ({}), manage: true, call: () => service.discardSplitDraft }
];

const send = (method: string, path: string, body?: unknown, token?: string) =>
  fetch(`${base}${path}`, {
    method,
    headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

describe.each(endpoints)("$method $path ($name)", (endpoint) => {
  it("needs a signed-in account", async () => {
    const response = await send(endpoint.method, endpoint.path, endpoint.body?.());
    expect(response.status).toBe(401);
    expect(endpoint.call()).not.toHaveBeenCalled();
  });

  it("is not open to a shopper's account", async () => {
    const response = await send(endpoint.method, endpoint.path, endpoint.body?.(), tokenFor("customer", null));
    expect(response.status).toBe(403);
    expect(endpoint.call()).not.toHaveBeenCalled();
  });

  it.each(["owner", "manager"] as const)("lets a store %s through", async (tier) => {
    const response = await send(endpoint.method, endpoint.path, endpoint.body?.(), tokenFor("store_admin", tier));
    expect(response.status).toBe(200);
    expect(endpoint.call()).toHaveBeenCalledTimes(1);
  });

  it("lets a view-only teammate read but not change anything", async () => {
    const response = await send(endpoint.method, endpoint.path, endpoint.body?.(), tokenFor("store_admin", "viewer"));
    expect(response.status).toBe(endpoint.manage ? 403 : 200);
    expect(endpoint.call()).toHaveBeenCalledTimes(endpoint.manage ? 0 : 1);
  });

  it("keeps the website builder away from order-desk staff entirely", async () => {
    const response = await send(endpoint.method, endpoint.path, endpoint.body?.(), tokenFor("store_admin", "staff"));
    expect(response.status).toBe(403);
    expect(endpoint.call()).not.toHaveBeenCalled();
  });
});

describe("denials are audited", () => {
  it("records who tried to change the hero without permission", async () => {
    await send("PUT", "/home/sections/hero/split/draft", { config: validDraft() }, tokenFor("store_admin", "viewer"));
    expect(recordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "permission.denied",
        metadata: expect.objectContaining({ resource: "websiteBuilder", action: "manage", staffTier: "viewer" })
      })
    );
  });
});

describe("what reaches the service", () => {
  const owner = () => tokenFor("store_admin", "owner");

  it("reads the page the URL names, lower-cased", async () => {
    await send("GET", "/Home/sections/hero/split", undefined, owner());
    expect(service.getSplit).toHaveBeenCalledWith("home");
  });

  it("refuses a page key that isn't a slug", async () => {
    const response = await send("GET", "/bad%20key!/sections/hero/split", undefined, owner());
    expect(response.status).toBe(400);
    expect(service.getSplit).not.toHaveBeenCalled();
  });

  it("passes a draft, the signed-in user and the revision the editor loaded to the service", async () => {
    const config = validDraft();
    const response = await send("PUT", "/home/sections/hero/split/draft", { config, expectedRevision: 4 }, owner());

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, message: "Draft saved", data: state });
    expect(service.saveSplitDraft).toHaveBeenCalledWith("home", config, "user-store_admin-owner", 4);
  });

  it("accepts a draft with no photo yet — it just can't be published", async () => {
    const response = await send("PUT", "/home/sections/hero/split/draft", { config: validDraft() }, owner());
    expect(response.status).toBe(200);
  });

  const wordsOf = (config: SplitConfig) => config.panels[1] as SplitWordsPanel;

  const damages: Array<[string, (config: SplitConfig) => unknown, string]> = [
    ["a single panel", (config) => ({ ...config, panels: [config.panels[0]] }), "panels"],
    ["four panels", (config) => ({ ...config, panels: [...config.panels, { ...config.panels[0], id: "p3" }, { ...config.panels[1], id: "p4" }] }), "panels"],
    ["two panels sharing an id", (config) => ({ ...config, panels: [config.panels[0], { ...config.panels[1], id: config.panels[0]!.id }] }), "panels.1.id"],
    ["an unknown setting", (config) => ({ ...config, surprise: true }), "config"],
    ["an unknown layout", (config) => ({ ...config, layout: "text_over_image" }), "layout"],
    [
      "a script in the heading",
      (config) => ({ ...config, panels: [config.panels[0], { ...wordsOf(config), content: { ...wordsOf(config).content, heading: "<script>x</script>" } }] }),
      "heading"
    ],
    ["a colour that isn't a hex colour", (config) => ({ ...config, panels: [config.panels[0], { ...wordsOf(config), background: { color: "red" } }] }), "color"]
  ];

  it.each(damages)("rejects %s with a field-level message", async (_name, damage, field) => {
    const response = await send("PUT", "/home/sections/hero/split/draft", { config: damage(validDraft()) }, owner());

    expect(response.status).toBe(400);
    const body = (await response.json()) as { success: boolean; errors: Array<{ field: string; message: string }> };
    expect(body.success).toBe(false);
    expect(body.errors.some((error) => error.field.includes(field)), JSON.stringify(body.errors)).toBe(true);
    expect(service.saveSplitDraft).not.toHaveBeenCalled();
  });

  it("rejects extra fields next to the config", async () => {
    const response = await send("PUT", "/home/sections/hero/split/draft", { config: validDraft(), published: {} }, owner());
    expect(response.status).toBe(400);
    expect(service.saveSplitDraft).not.toHaveBeenCalled();
  });

  it("publishes the saved draft when no config is sent", async () => {
    const response = await send("POST", "/home/sections/hero/split/publish", {}, owner());

    expect(response.status).toBe(200);
    expect(service.publishSplit).toHaveBeenCalledWith("home", undefined, "user-store_admin-owner", undefined);
  });

  it("refuses to publish a split that has no photo, and says so", async () => {
    const response = await send("POST", "/home/sections/hero/split/publish", { config: validDraft() }, owner());

    expect(response.status).toBe(400);
    const body = (await response.json()) as { errors: Array<{ field: string; message: string }> };
    expect(body.errors.map((error) => error.message)).toContain("Add a photo before publishing");
    expect(service.publishSplit).not.toHaveBeenCalled();
  });

  it("refuses to publish a heading-less split", async () => {
    const config = validPublishable();
    (config.panels[1] as SplitWordsPanel).content.heading = "  ";
    const response = await send("POST", "/home/sections/hero/split/publish", { config }, owner());

    expect(response.status).toBe(400);
    expect(service.publishSplit).not.toHaveBeenCalled();
  });

  it("passes the revision through on publish", async () => {
    const config = validPublishable();
    await send("POST", "/home/sections/hero/split/publish", { config, expectedRevision: 2 }, owner());
    expect(service.publishSplit).toHaveBeenCalledWith("home", config, "user-store_admin-owner", 2);
  });

  it("discards with or without a body", async () => {
    await send("POST", "/home/sections/hero/split/discard-draft", undefined, owner());
    expect(service.discardSplitDraft).toHaveBeenLastCalledWith("home", "user-store_admin-owner", undefined);

    await send("POST", "/home/sections/hero/split/discard-draft", { expectedRevision: 5 }, owner());
    expect(service.discardSplitDraft).toHaveBeenLastCalledWith("home", "user-store_admin-owner", 5);
  });

  it("turns a stale-revision conflict from the service into a 409", async () => {
    const { ApiError } = await import("../utils/api-error.js");
    service.saveSplitDraft.mockRejectedValue(new ApiError(409, "This hero was changed in another tab"));

    const response = await send("PUT", "/home/sections/hero/split/draft", { config: validDraft(), expectedRevision: 1 }, owner());
    expect(response.status).toBe(409);
  });
});
