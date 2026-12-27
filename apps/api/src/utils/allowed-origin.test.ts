import { describe, expect, it } from "vitest";
import { isAllowedOrigin, withLocalShops } from "./allowed-origin.js";

const allowed = ["https://admin.example.com", "https://*.shops.example.com"];

describe("which addresses may use the API from a browser", () => {
  it.each(["https://admin.example.com", "https://noor.shops.example.com"])("%s may", (origin) => expect(isAllowedOrigin(origin, allowed)).toBe(true));

  it.each([
    "https://shops.example.com",
    "https://.shops.example.com",
    "https://evil.com/.shops.example.com",
    "https://evil.com#.shops.example.com",
    "https://a.b.shops.example.com",
    "http://noor.shops.example.com",
    "https://noor.shops.example.com.evil.com",
    "https://other.example.com",
    "null"
  ])("%s may not", (origin) => expect(isAllowedOrigin(origin, allowed)).toBe(false));

  it("does not take a star alone, or one in the middle of a name", () => {
    expect(isAllowedOrigin("https://noor.example.com", ["*", "https://*", "https://no*.example.com"])).toBe(false);
  });
});

describe("on a developer's computer", () => {
  const local = withLocalShops(["http://localhost:3000", "http://localhost:3001", "https://admin.example.com"]);

  it.each(["http://localhost:3000", "http://noor.localhost:3000", "https://admin.example.com"])("%s may", (origin) => expect(isAllowedOrigin(origin, local)).toBe(true));

  it.each(["http://noor.localhost:9999", "https://noor.localhost:3000", "http://noor.localhost:3000.evil.com", "http://localhost:3000.evil.com", "https://noor.admin.example.com"])("%s may not", (origin) =>
    expect(isAllowedOrigin(origin, local)).toBe(false)
  );
});
