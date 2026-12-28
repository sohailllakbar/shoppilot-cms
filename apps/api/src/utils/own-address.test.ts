import { describe, expect, it } from "vitest";
import { isPublicNumber } from "./address-check.js";
import { isOurs, keyOf, linesFor, namesOf, proofLine, readAddress, slugInOurs, splitAddress } from "./own-address.js";

describe("a web address of its own", () => {
  it.each([
    ["noor.pk", "noor.pk"],
    [" https://www.Noor.pk/shop?a=1 ", "www.noor.pk"],
    ["shop.noor.com.pk", "shop.noor.com.pk"],
    ["noor.com.pk.", "noor.com.pk"],
    ["نور.com", "xn--wgb5bg.com"],
    ["my-shop.store", "my-shop.store"]
  ])("understands %s", (text, name) => expect(readAddress(text)).toBe(name));

  it.each(["", "noor", "com.pk", "co.uk", "noor pk", "me@noor.pk", "noor.pk:8080", "127.0.0.1", "[::1]", "localhost", "a.localhost", "db.internal", "printer.local", "-a.pk", "a..pk", "noor.pk@evil.com", `${"a".repeat(64)}.pk`])("refuses %s", (text) => expect(readAddress(text)).toBeNull());

  it("knows what was bought, and which two names belong together", () => {
    expect(splitAddress("shop.noor.com.pk")).toEqual({ bought: "noor.com.pk", front: "shop" });
    expect(splitAddress("noor.pk")).toEqual({ bought: "noor.pk", front: "" });
    expect(namesOf("noor.pk")).toEqual(["noor.pk", "www.noor.pk"]);
    expect(namesOf("www.noor.com.pk")).toEqual(["www.noor.com.pk", "noor.com.pk"]);
    expect(namesOf("shop.noor.pk")).toEqual(["shop.noor.pk"]);
    expect(keyOf("www.noor.pk")).toBe(keyOf("noor.pk"));
  });

  it("says what to write down", () => {
    expect(linesFor("noor.pk", "noor.example.com", ["1.1.1.1"])).toEqual([{ type: "CNAME", name: "www", value: "noor.example.com" }, { type: "A", name: "@", value: "1.1.1.1" }]);
    expect(linesFor("shop.noor.pk", "noor.example.com", ["1.1.1.1"])).toEqual([{ type: "CNAME", name: "shop", value: "noor.example.com" }]);
    expect(proofLine("www.noor.pk", "abc")).toEqual({ type: "TXT", name: "_shoppilot", value: "shop-abc" });
    expect(proofLine("shop.noor.pk", "abc").name).toBe("_shoppilot.shop");
  });

  it("knows our own addresses", () => {
    const pattern = "https://{slug}.shops.example.com";
    expect(slugInOurs("noor.shops.example.com", pattern)).toBe("noor");
    for (const host of ["www.shops.example.com", "shops.example.com", "a.b.shops.example.com", "noor.pk", "evilshops.example.com"]) expect(slugInOurs(host, pattern)).toBeNull();
    expect(slugInOurs("noor.localhost", "http://{slug}.localhost:3000")).toBe("noor");
    expect(slugInOurs("noor.example.com", "https://www.example.com")).toBeNull();
    expect([isOurs("noor.shops.example.com", pattern), isOurs("shops.example.com", pattern), isOurs("notshops.example.com", pattern)]).toEqual([true, true, false]);
  });

  it.each(["127.0.0.1", "10.1.2.3", "172.31.0.1", "192.168.100.53", "169.254.169.254", "100.64.1.1", "0.0.0.0", "224.0.0.1", "::1", "::ffff:10.0.0.1", "fe80::1", "fd00::1", "2001:db8::1", "2002:a00:1::", "64:ff9b::a00:1", "nonsense", ""])("never goes to %s", (address) => expect(isPublicNumber(address)).toBe(false));
  it.each(["1.1.1.1", "172.32.0.1", "76.76.21.21", "2606:4700::1111"])("may go to %s", (address) => expect(isPublicNumber(address)).toBe(true));
});
