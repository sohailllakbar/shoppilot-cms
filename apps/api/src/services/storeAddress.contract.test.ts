import { describe, expect, it } from "vitest";
import { resolveStoreSlugFromHost } from "../../../storefront/src/lib/store-slug.js";

describe("which store an address belongs to", () => {
  it.each([
    ["noor.shoppilot.app", "noor"],
    ["noor.shoppilot.com.pk", "noor"],
    ["noor.localhost:3000", "noor"]
  ])("%s is the store %s", (host, slug) => expect(resolveStoreSlugFromHost(host)).toBe(slug));

  it.each(["localhost:3000", "mystore.com", "www.mystore.com", "mystore.com.pk", "www.mystore.com.pk", "mystore.pk", "mystore.co.uk", "127.0.0.1:3000", "192.168.1.20:3000"])(
    "%s names no store, so the default store opens",
    (host) => expect(resolveStoreSlugFromHost(host)).toBeNull()
  );
});
