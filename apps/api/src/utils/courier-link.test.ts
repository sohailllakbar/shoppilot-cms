import { describe, expect, it } from "vitest";
import { learnLink, makeLink } from "./courier-link.js";

describe("the links of a courier", () => {
  it("makes the link of the next parcel out of the first one", () => {
    const pattern = learnLink("https://courier.example/track?cn=7712345678&lang=en", "7712345678");
    expect(makeLink(pattern, "7799999999")).toBe("https://courier.example/track?cn=7799999999&lang=en");
    expect(makeLink(learnLink("https://courier.example/t/ab-12345", "AB-12345"), "CD 9$&")).toBe("https://courier.example/t/CD%209%24%26");
  });

  it("learns nothing from a link without the number, from a short number, and from what is no link", () => {
    expect(learnLink("https://courier.example/track", "7712345678")).toBe("");
    expect(learnLink("https://courier.example/track/12", "12")).toBe("");
    expect(learnLink("javascript:7712345678", "7712345678")).toBe("");
    expect(makeLink("", "7712345678")).toBe("");
  });
});
