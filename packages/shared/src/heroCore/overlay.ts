import { withAlpha } from "./colors";
import { heroPositionFocal } from "./options";
import type { HeroOverlay, HeroOverlayPreset, HeroOverlayStop } from "./types";

const blackStops = (from: number, to: number, fadeAt: number): HeroOverlayStop[] => [
  { color: "#000000", opacity: from, position: 0 },
  { color: "#000000", opacity: to, position: fadeAt }
];

const base: HeroOverlay = {
  enabled: true,
  preset: "custom",
  type: "solid",
  color: "#000000",
  opacity: 40,
  angle: 90,
  radialPosition: "center",
  stops: blackStops(70, 0, 70)
};

/**
 * The one-click overlays. Every preset is just a full `HeroOverlay`, so
 * picking one never leaves hidden state behind and "Custom" can start from
 * whichever preset the merchant was last looking at.
 */
export const overlayPresets: Record<Exclude<HeroOverlayPreset, "custom">, HeroOverlay> = {
  none: { ...base, preset: "none", enabled: false, opacity: 0 },
  light: { ...base, preset: "light", opacity: 20 },
  balanced: { ...base, preset: "balanced", opacity: 40 },
  strong: { ...base, preset: "strong", opacity: 60 },
  left_gradient: {
    ...base,
    preset: "left_gradient",
    type: "linear",
    angle: 90,
    opacity: 100,
    stops: blackStops(75, 0, 70)
  },
  bottom_gradient: {
    ...base,
    preset: "bottom_gradient",
    type: "linear",
    angle: 0,
    opacity: 100,
    stops: blackStops(72, 0, 65)
  }
};

export const overlayPresetLabels: Record<HeroOverlayPreset, string> = {
  none: "No overlay",
  light: "Light",
  balanced: "Balanced dark",
  strong: "Strong dark",
  left_gradient: "Left gradient",
  bottom_gradient: "Bottom gradient",
  custom: "Custom"
};

export const applyOverlayPreset = (preset: Exclude<HeroOverlayPreset, "custom">): HeroOverlay => {
  const source = overlayPresets[preset];
  return { ...source, stops: source.stops.map((stop) => ({ ...stop })) };
};

/**
 * The CSS `background` for the overlay layer, or null when it should not
 * render at all. Colours come out of `withAlpha`, which only ever emits
 * `rgba(n,n,n,n)`, so nothing user-supplied reaches the stylesheet verbatim.
 */
export const overlayBackground = (overlay: HeroOverlay): string | null => {
  if (!overlay.enabled || overlay.opacity <= 0) return null;

  if (overlay.type === "solid") {
    const color = withAlpha(overlay.color, overlay.opacity);
    return `linear-gradient(${color},${color})`;
  }

  const strength = overlay.opacity;
  const stops = [...overlay.stops]
    .sort((a, b) => a.position - b.position)
    .map((stop) => `${withAlpha(stop.color, (stop.opacity * strength) / 100)} ${Math.round(stop.position)}%`)
    .join(",");

  if (overlay.type === "linear") return `linear-gradient(${Math.round(overlay.angle)}deg,${stops})`;

  const focal = heroPositionFocal[overlay.radialPosition];
  return `radial-gradient(circle at ${focal.x}% ${focal.y}%,${stops})`;
};

/**
 * The strongest opaque colour the overlay puts between the photo and the
 * text, for the contrast hint. A gradient is judged by its *darkest-to-text*
 * stop, which is deliberately the optimistic end — the hint says "likely
 * fine", never "guaranteed", because the photo underneath is unknown.
 */
/**
 * A tint that suits the text on top of it: light text wants a dark tint, dark
 * text wants a light one. `strength` is how firmly the photo is pushed back.
 */
export const overlayForText = (tone: "light" | "dark", strength: "light" | "balanced" | "strong"): HeroOverlay => {
  if (tone === "light") return applyOverlayPreset(strength);
  const opacity = { light: 24, balanced: 38, strong: 55 }[strength];
  return { ...applyOverlayPreset("light"), preset: "custom", type: "solid", color: "#ffffff", opacity };
};

export const overlayBackdropSample = (overlay: HeroOverlay): { color: string; opacity: number } | null => {
  if (!overlay.enabled || overlay.opacity <= 0) return null;
  if (overlay.type === "solid") return { color: overlay.color, opacity: overlay.opacity };
  const strongest = overlay.stops.reduce((best, stop) => (stop.opacity > best.opacity ? stop : best), overlay.stops[0] ?? {
    color: "#000000",
    opacity: 0,
    position: 0
  });
  return { color: strongest.color, opacity: (strongest.opacity * overlay.opacity) / 100 };
};
