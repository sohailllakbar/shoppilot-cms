import { describe, expect, it } from "vitest";
import { createStoreAdminSchema, createStoreSchema, listStoresSchema } from "./store.validation.js";

describe("createStoreSchema", () => {
  it("accepts a valid store payload", () => {
    const result = createStoreSchema.safeParse({
      body: { name: "Client One", slug: "client-one", plan: "starter" }
    });
    expect(result.success).toBe(true);
  });

  it("defaults plan to free when omitted", () => {
    const result = createStoreSchema.safeParse({ body: { name: "Client One", slug: "client-one" } });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.body.plan).toBe("free");
    }
  });

  it("rejects a slug with uppercase letters", () => {
    const result = createStoreSchema.safeParse({ body: { name: "Client One", slug: "Client-One" } });
    expect(result.success).toBe(false);
  });

  it("rejects a slug with spaces", () => {
    const result = createStoreSchema.safeParse({ body: { name: "Client One", slug: "client one" } });
    expect(result.success).toBe(false);
  });

  it("rejects a slug that is too short", () => {
    const result = createStoreSchema.safeParse({ body: { name: "Client One", slug: "a" } });
    expect(result.success).toBe(false);
  });

  it("rejects a missing name", () => {
    const result = createStoreSchema.safeParse({ body: { slug: "client-one" } });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid plan value", () => {
    const result = createStoreSchema.safeParse({ body: { name: "Client One", slug: "client-one", plan: "enterprise" } });
    expect(result.success).toBe(false);
  });
});

describe("createStoreAdminSchema", () => {
  const validId = "507f1f77bcf86cd799439011";

  it("accepts a valid admin payload", () => {
    const result = createStoreAdminSchema.safeParse({
      params: { id: validId },
      body: { name: "Store Admin", email: "admin@example.com", password: "password123" }
    });
    expect(result.success).toBe(true);
  });

  it("lowercases the email", () => {
    const result = createStoreAdminSchema.safeParse({
      params: { id: validId },
      body: { name: "Store Admin", email: "ADMIN@Example.com", password: "password123" }
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.body.email).toBe("admin@example.com");
    }
  });

  it("rejects an invalid store id", () => {
    const result = createStoreAdminSchema.safeParse({
      params: { id: "not-an-id" },
      body: { name: "Store Admin", email: "admin@example.com", password: "password123" }
    });
    expect(result.success).toBe(false);
  });

  it("rejects a password shorter than 8 characters", () => {
    const result = createStoreAdminSchema.safeParse({
      params: { id: validId },
      body: { name: "Store Admin", email: "admin@example.com", password: "short" }
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = createStoreAdminSchema.safeParse({
      params: { id: validId },
      body: { name: "Store Admin", email: "not-an-email", password: "password123" }
    });
    expect(result.success).toBe(false);
  });
});

describe("listStoresSchema", () => {
  it("applies pagination defaults", () => {
    const result = listStoresSchema.safeParse({ query: {} });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.query.page).toBe(1);
      expect(result.data.query.limit).toBe(20);
    }
  });

  it("rejects an invalid status", () => {
    const result = listStoresSchema.safeParse({ query: { status: "archived" } });
    expect(result.success).toBe(false);
  });
});
