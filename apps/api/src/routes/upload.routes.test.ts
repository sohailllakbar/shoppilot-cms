import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { UserRole } from "../models/user.model.js";

// env.ts refuses to load without these. The test never reaches a database or
// Cloudinary: the account lookup is faked below, and every request that gets
// past the auth gate is one the controller rejects before it uploads anything.
vi.stubEnv("CLIENT_URL", "http://localhost:3000");
vi.stubEnv("JWT_SECRET", "upload-route-test-secret");
vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/upload-route-test");

type FakeAccount = { id: string; email: string; role: UserRole; staffTier: string | null; isActive: boolean; storeId: string | null };

const accounts = vi.hoisted(() => new Map<string, FakeAccount>());

vi.mock("../models/user.model.js", () => ({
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

const storeId = "665f1a2b3c4d5e6f7a8b9c0d";

let server: Server;
let uploadUrl: string;
let tokenFor: (role: UserRole) => string;

beforeAll(async () => {
  const { uploadRouter } = await import("./upload.routes.js");
  const { errorMiddleware } = await import("../middleware/error.middleware.js");
  const { signAuthToken } = await import("../utils/jwt.js");

  tokenFor = (role) => {
    const userId = `user-${role}`;
    accounts.set(userId, { id: userId, email: `${role}@example.com`, role, staffTier: "owner", isActive: true, storeId });
    return signAuthToken({ userId, role, storeId });
  };

  const app = express();
  app.use("/api/uploads", uploadRouter);
  app.use(errorMiddleware);

  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  uploadUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/uploads/image`;
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

const formWithFile = (type: string, name: string) => {
  const form = new FormData();
  form.append("image", new Blob([new Uint8Array([1, 2, 3, 4])], { type }), name);
  return form;
};

const upload = (body: FormData, token?: string) =>
  fetch(uploadUrl, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : undefined, body });

describe("POST /api/uploads/image access", () => {
  it("turns an anonymous upload away", async () => {
    const response = await upload(formWithFile("image/png", "tiny.png"));

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ success: false, message: "Authentication required" });
  });

  it("checks who is calling before it looks at the file", async () => {
    // A text file would be refused by the file filter with a 400 if multer ran
    // first; a 401 proves the request never got as far as reading the upload.
    const response = await upload(formWithFile("text/plain", "notes.txt"));

    expect(response.status).toBe(401);
  });

  it("rejects a token that does not verify", async () => {
    const response = await upload(formWithFile("image/png", "tiny.png"), "not-a-real-token");

    expect(response.status).toBe(401);
  });

  it("rejects a valid token whose account no longer exists", async () => {
    const { signAuthToken } = await import("../utils/jwt.js");
    const response = await upload(formWithFile("image/png", "tiny.png"), signAuthToken({ userId: "deleted-user", role: "store_admin", storeId }));

    expect(response.status).toBe(401);
  });

  it("refuses a customer account", async () => {
    const response = await upload(formWithFile("image/png", "tiny.png"), tokenFor("customer"));

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ success: false, message: "Insufficient permissions" });
  });

  it("refuses a platform admin, who reaches store tools by impersonating a store account", async () => {
    const response = await upload(formWithFile("image/png", "tiny.png"), tokenFor("platform_admin"));

    expect(response.status).toBe(403);
  });

  it.each<UserRole>(["store_admin", "super_admin"])("lets a %s through to the upload itself", async (role) => {
    // No file is attached, so the controller answers 400 before it would call
    // Cloudinary. Getting that 400 (and not a 401 or 403) shows the gate opened.
    const response = await upload(new FormData(), tokenFor(role));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ success: false, message: "Image file is required" });
  });
});
