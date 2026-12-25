import { describe, expect, it } from "vitest";
import { isAllowedOrigin } from "./allowed-origin.js";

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
