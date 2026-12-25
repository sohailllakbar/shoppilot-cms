/**
 * Colour helpers. Only hex (`#rgb`, `#rrggbb`) and `transparent` are accepted
 * anywhere in the hero config. That is a security property as much as a
 * convenience: colours end up inside generated CSS, and a closed grammar means
 * a stored value can never carry a declaration, a URL or a closing brace.
 */

const hexPattern = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const isHexColor = (value: unknown): value is string => typeof value === "string" && hexPattern.test(value);

export const isColorValue = (value: unknown): value is string => value === "transparent" || isHexColor(value);

export const readColor = (value: unknown, fallback: string): string => {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return isColorValue(trimmed) ? trimmed.toLowerCase() : fallback;
};

export const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
  const normalized = hex.replace("#", "");
  const full = normalized.length === 3 ? normalized.split("").map((c) => c + c).join("") : normalized;
  const value = Number.parseInt(full, 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
};

/** `rgba()` from a hex colour and a 0–100 opacity. `transparent` stays transparent. */
export const withAlpha = (color: string, opacityPercent: number): string => {
  if (color === "transparent" || !isHexColor(color)) return "rgba(0,0,0,0)";
  const { r, g, b } = hexToRgb(color);
  const alpha = Math.min(100, Math.max(0, opacityPercent)) / 100;
  return `rgba(${r},${g},${b},${Number(alpha.toFixed(3))})`;
};

const channelLuminance = (value: number) => {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = ({ r, g, b }: { r: number; g: number; b: number }) =>
  0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);

/** WCAG 2.x contrast ratio between two hex colours, or null if either is not hex. */
export const contrastRatio = (a: string, b: string): number | null => {
  if (!isHexColor(a) || !isHexColor(b)) return null;
  const la = relativeLuminance(hexToRgb(a));
  const lb = relativeLuminance(hexToRgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/** Blends a hex colour over another by a 0–100 opacity and returns the hex result. */
export const blendHex = (foreground: string, opacityPercent: number, background: string): string => {
  if (!isHexColor(foreground) || !isHexColor(background)) return background;
  const alpha = Math.min(100, Math.max(0, opacityPercent)) / 100;
  const fg = hexToRgb(foreground);
  const bg = hexToRgb(background);
  const mix = (f: number, b: number) => Math.round(f * alpha + b * (1 - alpha));
  const toHex = (channel: number) => channel.toString(16).padStart(2, "0");
  return `#${toHex(mix(fg.r, bg.r))}${toHex(mix(fg.g, bg.g))}${toHex(mix(fg.b, bg.b))}`;
};
