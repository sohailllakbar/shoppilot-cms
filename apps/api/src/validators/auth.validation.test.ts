import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth.validation.js";

describe("registerSchema", () => {
  it("accepts a valid registration payload", () => {
    const result = registerSchema.safeParse({
      body: { name: "Jane Doe", email: "jane@example.com", password: "password123" }
    });
    expect(result.success).toBe(true);
  });

  // Security: this endpoint must never be able to create anything but a
  // customer — staff accounts have their own controlled creation path
  // (store.service.ts's createStoreAdmin). A caller sending `role` gets it
  // silently stripped (zod's default unknown-key behavior) rather than
  // rejected, but either way registerUser() hardcodes role: "customer"
  // downstream regardless of what's in the parsed body — a role field
  // being ignored here is not itself the safety property, the service
  // layer never reading one is.
  it("has no role field in its schema at all — role: platform_admin in the payload is silently stripped, not honored", () => {
    const result = registerSchema.safeParse({
      body: { name: "Jane Doe", email: "jane@example.com", password: "password123", role: "platform_admin" }
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect("role" in result.data.body).toBe(false);
    }
  });

  it("rejects a password shorter than 8 characters", () => {
    const result = registerSchema.safeParse({
      body: { name: "Jane Doe", email: "jane@example.com", password: "short" }
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = registerSchema.safeParse({
      body: { name: "Jane Doe", email: "not-an-email", password: "password123" }
    });
    expect(result.success).toBe(false);
  });

  it("rejects a name shorter than 2 characters", () => {
    const result = registerSchema.safeParse({
      body: { name: "J", email: "jane@example.com", password: "password123" }
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("accepts a valid login payload", () => {
    const result = loginSchema.safeParse({ body: { email: "jane@example.com", password: "anything" } });
    expect(result.success).toBe(true);
  });

  it("rejects an empty password", () => {
    const result = loginSchema.safeParse({ body: { email: "jane@example.com", password: "" } });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = loginSchema.safeParse({ body: { email: "not-an-email", password: "anything" } });
    expect(result.success).toBe(false);
  });
});
