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
/** Stands in for Cloudinary, so that nothing here can reach a real account. */
const fetched = vi.hoisted(() => ({ upload: vi.fn(), isReady: true }));
vi.mock("../config/cloudinary.js", () => ({ cloudinary: { uploader: { upload: fetched.upload } }, isCloudinaryConfigured: () => fetched.isReady }));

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
let copyUrl: string;
let tokenFor: (role: UserRole, staffTier?: string) => string;

beforeAll(async () => {
  const { uploadRouter } = await import("./upload.routes.js");
  const { errorMiddleware } = await import("../middleware/error.middleware.js");
  const { signAuthToken } = await import("../utils/jwt.js");

  tokenFor = (role, staffTier = "owner") => {
    const userId = `user-${role}-${staffTier}`;
    accounts.set(userId, { id: userId, email: `${role}@example.com`, role, staffTier, isActive: true, storeId });
    return signAuthToken({ userId, role, storeId });
  };

  const app = express();
  app.use(express.json());
  app.use("/api/uploads", uploadRouter);
  app.use(errorMiddleware);

  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  uploadUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/uploads/image`;
  copyUrl = uploadUrl.replace("/image", "/copy");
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

it("knows real photos by their first bytes", async () => {
  const { isRealImage } = await import("../middleware/upload.middleware.js");
  const bytes = (...parts: Array<number[] | string>) => Buffer.concat(parts.map((part) => (typeof part === "string" ? Buffer.from(part) : Buffer.from(part))));

  expect(isRealImage(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
  expect(isRealImage(bytes([0x89], "PNG\r\n", [0x1a, 0x0a]))).toBe(true);
  expect(isRealImage(bytes("RIFF", [1, 2, 3, 4], "WEBPVP8 "))).toBe(true);
  expect(isRealImage(bytes("<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>"))).toBe(false);
  expect(isRealImage(bytes("RIFF", [1, 2, 3, 4], "WAVEfmt "))).toBe(false);
  expect(isRealImage(Buffer.alloc(0))).toBe(false);
});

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

  it.each(["viewer", "staff"])("refuses a %s, who may not change products or pages", async (tier) => {
    const response = await upload(formWithFile("image/png", "tiny.png"), tokenFor("store_admin", tier));

    expect(response.status).toBe(403);
  });

  it("refuses a file that only says it is a photo", async () => {
    const response = await upload(formWithFile("image/png", "tiny.png"), tokenFor("store_admin"));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ message: "This file is not a real JPG, PNG or WEBP photo" });
  });

  it.each<UserRole>(["store_admin", "super_admin"])("lets a %s through to the upload itself", async (role) => {
    // No file is attached, so the controller answers 400 before it would call
    // Cloudinary. Getting that 400 (and not a 401 or 403) shows the gate opened.
    const response = await upload(new FormData(), tokenFor(role));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ success: false, message: "Image file is required" });
  });
});

describe("POST /api/uploads/copy", () => {
  const copy = async (url: unknown, token = tokenFor("store_admin")) => {
    const response = await fetch(copyUrl, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ url }) });
    return { status: response.status, ...((await response.json()) as { message: string; data?: unknown }) };
  };
  const link = "https://cdn.example.com/files/kurta.jpg?v=1";

  it("puts the photo into the shop's own folder", async () => {
    fetched.upload.mockReset().mockResolvedValue({ secure_url: "https://photos.example.com/1.jpg", public_id: "1", width: 800, height: 1000 });
    expect(await copy(link)).toMatchObject({ status: 201, data: { url: "https://photos.example.com/1.jpg", publicId: "1", width: 800, height: 1000 } });
    expect(fetched.upload).toHaveBeenCalledExactlyOnceWith(link, expect.objectContaining({ folder: `shoppilot/stores/${storeId}/uploads`, resource_type: "image", transformation: [{ width: 2400, height: 2400, crop: "limit" }] }));
  });

  it("only takes web addresses that everybody can open", async () => {
    fetched.upload.mockReset();
    const wrong = ["", "/etc/passwd", "C:/secret.txt", "file:///etc/passwd", "s3://bucket/a.jpg", "data:image/png;base64,AAAA", "ftp://example.com/a.jpg", "http://localhost/a.jpg", "http://127.0.0.1/a.jpg", "http://2130706433/a.jpg", "http://[::1]/a.jpg", "http://photos.internal/a.jpg", "https://me:secret@example.com/a.jpg", 5, undefined];
    for (const url of wrong) expect([url, (await copy(url)).status]).toEqual([url, 400]);
    expect(fetched.upload).not.toHaveBeenCalled();
  });

  it("is only for people who may change products", async () => {
    expect((await copy(link, "")).status).toBe(401);
    for (const tier of ["viewer", "staff"]) expect((await copy(link, tokenFor("store_admin", tier))).status).toBe(403);
    expect((await copy(link, tokenFor("customer"))).status).toBe(403);
  });

  it("tells a missing photo from a service that is down, so that a move can stop in time", async () => {
    fetched.upload.mockReset().mockRejectedValueOnce({ http_code: 404 }).mockRejectedValueOnce({ http_code: 400 }).mockRejectedValueOnce({ http_code: 401 }).mockRejectedValueOnce(new Error("timeout"));
    expect([(await copy(link)).status, (await copy(link)).status, (await copy(link)).status, (await copy(link)).status]).toEqual([422, 422, 503, 503]);
    fetched.isReady = false;
    expect(await copy(link)).toMatchObject({ status: 503, message: expect.stringContaining("not set up") });
    fetched.isReady = true;
  });
});
