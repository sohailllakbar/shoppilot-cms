import { describe, expect, it } from "vitest";
import { requestedStoreSlug } from "./tenant-context.middleware.js";

const slugOf = (method: string, headers: Record<string, string>, query: Record<string, unknown>) => requestedStoreSlug({ method, headers, query } as never);

describe("which store a request is for", () => {
  it("takes the header, or the address of a plain read", () => {
    expect(slugOf("GET", { "x-store-slug": "noor" }, {})).toBe("noor");
    expect(slugOf("GET", {}, { _store: "noor" })).toBe("noor");
    expect(slugOf("GET", { "x-store-slug": "noor" }, { _store: "other" })).toBe("noor");
  });

  it("uses the main store only when no store is named", () => {
    expect(slugOf("GET", {}, {})).toBeUndefined();
    expect(slugOf("GET", {}, { _store: "" })).toBeUndefined();
  });

  it("never lets an address choose the store for a change", () => {
    expect(slugOf("POST", {}, { _store: "noor" })).toBeUndefined();
    expect(slugOf("DELETE", { "x-store-slug": "noor" }, { _store: "other" })).toBe("noor");
  });

  it("finds no store for an address that names two, instead of showing the main one", () => {
    expect(slugOf("GET", {}, { _store: ["noor", "other"] })).toBe("?");
  });
});
