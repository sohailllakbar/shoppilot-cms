import { describe, expect, it } from "vitest";
import { alignForPosition, analyzePlacement } from "../../../../packages/shared/src/heroCore/placement";

/** Builds a width×height RGBA image whose brightness comes from `shade(x, y)` (0–255). */
const image = (width: number, height: number, shade: (x: number, y: number) => number) => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const value = shade(x, y);
      const offset = (y * width + x) * 4;
      data[offset] = value;
      data[offset + 1] = value;
      data[offset + 2] = value;
      data[offset + 3] = 255;
    }
  }
  return { data, width, height };
};

describe("analyzePlacement", () => {
  it("puts light text on a calm dark left side when the subject is bright and on the right", () => {
    // Right two thirds: busy bright stripes (the "model"). Left third: smooth dark wall.
    const photo = image(160, 90, (x, y) => (x < 53 ? 25 : 150 + ((x * 7 + y * 13) % 90)));
    const result = analyzePlacement(photo)!;
    expect(["top_left", "center_left", "bottom_left"]).toContain(result.position);
    expect(result.textTone).toBe("light");
  });

  it("chooses dark text over a bright calm area", () => {
    const photo = image(160, 90, (x) => (x > 107 ? 235 : 90 + ((x * 11) % 120)));
    const result = analyzePlacement(photo)!;
    expect(result.position.endsWith("right")).toBe(true);
    expect(result.textTone).toBe("dark");
  });

  it("avoids the middle of an otherwise uniform photo", () => {
    const result = analyzePlacement(image(160, 90, () => 30))!;
    expect(result.position).not.toBe("center");
  });

  it("asks for a strong overlay when the whole photo is busy", () => {
    const result = analyzePlacement(image(160, 90, (x, y) => ((x * 37 + y * 91) % 2 === 0 ? 20 : 235)))!;
    expect(result.overlay).toBe("strong");
  });

  it("never suggests dark text on a mid-tone area; it falls back to white text on a firm tint", () => {
    const result = analyzePlacement(image(160, 90, () => 128))!;
    expect(result.textTone).toBe("light");
    expect(result.overlay).toBe("strong");
    expect(result.confidence).toBeLessThan(0.6);
  });

  it("refuses input it cannot analyse", () => {
    expect(analyzePlacement({ data: new Uint8ClampedArray(16), width: 2, height: 2 })).toBeNull();
    expect(analyzePlacement({ data: new Uint8ClampedArray(10), width: 160, height: 90 })).toBeNull();
  });

  it("reports nine zones and matching alignment", () => {
    const result = analyzePlacement(image(90, 90, (x) => x * 2))!;
    expect(result.zones).toHaveLength(9);
    expect(alignForPosition("bottom_left")).toBe("left");
    expect(alignForPosition("center")).toBe("center");
    expect(alignForPosition("top_right")).toBe("right");
  });
});
