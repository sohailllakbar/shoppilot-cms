import { describe, expect, it } from "vitest";
import { applyOverlayPreset } from "../../../../packages/shared/src/heroTextOverImage/overlay";
import { createDefaultConfig } from "../../../../packages/shared/src/heroTextOverImage/defaults";
import { buildHeroCss } from "../../../../packages/shared/src/heroTextOverImage/css";

const phoneScrim = "linear-gradient(0deg,rgba(0,0,0,.74)";

describe("Text Over Image phone scrim", () => {
  it("adds a bottom-up scrim for light words on a dark overlay, on phones only", () => {
    const config = createDefaultConfig();
    config.overlay = applyOverlayPreset("left_gradient");
    config.typography.headingColor = "#ffffff";
    config.panel.enabled = false;
    const css = buildHeroCss(config);
    expect(css).toContain(phoneScrim);
    // It lives inside the phone container query, not in the base rules.
    expect(css.indexOf(phoneScrim)).toBeGreaterThan(css.lastIndexOf("@container toi (width <"));
  });

  it("leaves the overlay alone when the merchant switched it off", () => {
    const config = createDefaultConfig();
    config.overlay = applyOverlayPreset("none");
    expect(buildHeroCss(config)).not.toContain(phoneScrim);
  });

  it("leaves the overlay alone when a text panel already backs the words", () => {
    const config = createDefaultConfig();
    config.overlay = applyOverlayPreset("left_gradient");
    config.typography.headingColor = "#ffffff";
    config.panel.enabled = true;
    expect(buildHeroCss(config)).not.toContain(phoneScrim);
  });

  it("leaves the overlay alone for dark words (a black scrim would hurt them)", () => {
    const config = createDefaultConfig();
    config.overlay = applyOverlayPreset("left_gradient");
    config.typography.headingColor = "#111111";
    expect(buildHeroCss(config)).not.toContain(phoneScrim);
  });
});
