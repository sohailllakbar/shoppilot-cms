import { describe, expect, it } from "vitest";
import { isValidStaffTier, tierCan } from "./permissions.js";

describe("tierCan", () => {
  it("null tier (platform_admin, or a not-yet-backfilled legacy account) can do nothing", () => {
    expect(tierCan(null, "orders", "view")).toBe(false);
    expect(tierCan(null, "analytics", "view")).toBe(false);
    expect(tierCan(null, "settings", "manage")).toBe(false);
  });

  it("owner can view and manage every resource that has a manage action at all", () => {
    expect(tierCan("owner", "orders", "manage")).toBe(true);
    expect(tierCan("owner", "products", "manage")).toBe(true);
    expect(tierCan("owner", "staff", "manage")).toBe(true);
    expect(tierCan("owner", "billing", "manage")).toBe(true);
  });

  it("manager can run day-to-day operations but not staff or billing", () => {
    expect(tierCan("manager", "orders", "manage")).toBe(true);
    expect(tierCan("manager", "products", "manage")).toBe(true);
    expect(tierCan("manager", "settings", "manage")).toBe(true);
    expect(tierCan("manager", "staff", "manage")).toBe(false);
    expect(tierCan("manager", "billing", "manage")).toBe(false);
    expect(tierCan("manager", "billing", "view")).toBe(false);
  });

  it("staff can view and update order status, but cannot manage the order or the catalog", () => {
    expect(tierCan("staff", "orders", "view")).toBe(true);
    expect(tierCan("staff", "orderStatus", "manage")).toBe(true);
    expect(tierCan("staff", "orders", "manage")).toBe(false);
    expect(tierCan("staff", "products", "manage")).toBe(false);
    expect(tierCan("staff", "products", "view")).toBe(false);
  });

  it("staff can read and answer messages, but not open or change customer records", () => {
    expect(tierCan("staff", "customerContact", "view")).toBe(true);
    expect(tierCan("staff", "customerContact", "manage")).toBe(true);
    expect(tierCan("staff", "customers", "view")).toBe(false);
    expect(tierCan("staff", "customers", "manage")).toBe(false);
  });

  it("viewer is read-only everywhere it has any access, and has no access to staff/billing/orderStatus", () => {
    expect(tierCan("viewer", "orders", "view")).toBe(true);
    expect(tierCan("viewer", "orders", "manage")).toBe(false);
    expect(tierCan("viewer", "products", "view")).toBe(true);
    expect(tierCan("viewer", "products", "manage")).toBe(false);
    expect(tierCan("viewer", "orderStatus", "manage")).toBe(false);
    expect(tierCan("viewer", "staff", "view")).toBe(false);
    expect(tierCan("viewer", "billing", "view")).toBe(false);
  });

  it("no tier can view or manage analytics beyond view — analytics has no manage action", () => {
    expect(tierCan("owner", "analytics", "manage")).toBe(false);
    expect(tierCan("manager", "analytics", "view")).toBe(true);
  });
});

describe("isValidStaffTier", () => {
  it("accepts each real tier", () => {
    expect(isValidStaffTier("owner")).toBe(true);
    expect(isValidStaffTier("manager")).toBe(true);
    expect(isValidStaffTier("staff")).toBe(true);
    expect(isValidStaffTier("viewer")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isValidStaffTier("admin")).toBe(false);
    expect(isValidStaffTier("")).toBe(false);
    expect(isValidStaffTier(null)).toBe(false);
    expect(isValidStaffTier(undefined)).toBe(false);
    expect(isValidStaffTier(42)).toBe(false);
  });
});
