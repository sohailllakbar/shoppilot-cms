import { describe, expect, it } from "vitest";
import { assertOptionsChosen } from "./product-options.js";

const pick = (optionId: string, valueLabel: string, valueId = valueLabel.toLowerCase()) => ({ optionId, valueId, valueLabel });

describe("assertOptionsChosen", () => {
  const dress = { name: "Dress", sizes: ["S", "M"], colors: ["Red"], options: [] };

  it("rejects a product with sizes when no size was chosen", () => {
    expect(() => assertOptionsChosen(dress, [])).toThrow("Please choose a size for Dress");
  });

  it("rejects when only one of size and colour was chosen", () => {
    expect(() => assertOptionsChosen(dress, [pick("size", "M")])).toThrow("Please choose a color for Dress");
  });

  it("rejects a size the product does not have", () => {
    expect(() => assertOptionsChosen(dress, [pick("size", "XXL"), pick("color", "Red")])).toThrow("no longer available");
  });

  it("accepts a full choice", () => {
    expect(() => assertOptionsChosen(dress, [pick("size", "M"), pick("color", "Red")])).not.toThrow();
  });

  it("accepts a product with nothing to choose, including blank list entries", () => {
    expect(() => assertOptionsChosen({ name: "Scarf", sizes: [" "], colors: [] }, [])).not.toThrow();
  });

  it("uses saved options instead of the plain lists when both exist", () => {
    const shirt = {
      name: "Shirt",
      sizes: ["M"],
      colors: ["Red"],
      options: [{ id: "fit", name: "Select Fit", required: true, choices: [{ id: "slim" }, { id: "loose", enabled: false }] }]
    };
    expect(() => assertOptionsChosen(shirt, [])).toThrow("Please choose a fit for Shirt");
    expect(() => assertOptionsChosen(shirt, [pick("fit", "Loose")])).toThrow("no longer available");
    expect(() => assertOptionsChosen(shirt, [pick("fit", "Slim")])).not.toThrow();
  });

  it("does not demand optional options, or ones the shopper cannot see or pick", () => {
    const cap = {
      name: "Cap",
      options: [
        { id: "gift", name: "Gift wrap", required: false, choices: [{ id: "yes" }] },
        { id: "hidden", name: "Hidden", required: true, showOnStorefront: false, choices: [{ id: "a" }] },
        { id: "empty", name: "Empty", required: true, choices: [] }
      ]
    };
    expect(() => assertOptionsChosen(cap, [])).not.toThrow();
  });
});
