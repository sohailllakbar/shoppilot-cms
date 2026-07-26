import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth.validation.js";

describe("registerSchema", () => {
  it("accepts a valid registration payload", () => {
    const result = registerSchema.safeParse({
      body: { name: "Jane Doe", email: "jane@example.com", password: "password123" }
    });
    expect(result.success).toBe(true);
  });

  it("defaults role to customer when omitted", () => {
    const result = registerSchema.safeParse({
      body: { name: "Jane Doe", email: "jane@example.com", password: "password123" }
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.body.role).toBe("customer");
    }
  });

  it("accepts an explicit platform_admin role", () => {
    const result = registerSchema.safeParse({
      body: { name: "Jane Doe", email: "jane@example.com", password: "password123", role: "platform_admin" }
    });
    expect(result.success).toBe(true);
  });

  it("rejects an unknown role", () => {
    const result = registerSchema.safeParse({
      body: { name: "Jane Doe", email: "jane@example.com", password: "password123", role: "superuser" }
    });
    expect(result.success).toBe(false);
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
