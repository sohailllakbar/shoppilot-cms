import { readColor } from "./colors";
import { linkFromPath } from "./links";
import type { HeroButton, HeroFocalPoint } from "./types";

/**
 * Pieces of the "classic" hero form every style's converter needs. The original
 * builder stored flat fields; a style's `configFrom…` function turns them into
 * its own configuration, using these for the parts that mean the same thing
 * everywhere.
 */

/** The classic hero stored the photo's focus as one of five words; every style reads it as a point. */
export const legacyFocalPoints: Record<string, HeroFocalPoint> = {
  top: { x: 50, y: 0 },
  bottom: { x: 50, y: 100 },
  left: { x: 0, y: 50 },
  right: { x: 100, y: 50 },
  center: { x: 50, y: 50 }
};

export const legacyHeadingSizes: Record<string, number> = { small: 44, medium: 56, large: 64, extra_large: 80 };
export const legacyDescriptionSizes: Record<string, number> = { small: 16, medium: 18, large: 22 };

/** One classic button (text, link, style, colours, target) as a modern button, starting from `base`. */
export const legacyButton = (
  base: HeroButton,
  fields: { text?: string; link?: string; style?: string; background?: string; color?: string; target?: string },
  textColor: string
): HeroButton => {
  const variant = fields.style === "outline" ? "outline" : fields.style === "ghost" ? "text" : "solid";
  const color = readColor(fields.color, base.color);
  return {
    ...base,
    label: fields.text?.trim() || base.label,
    link: fields.link?.trim() ? linkFromPath(fields.link) : base.link,
    variant,
    background: readColor(fields.background, base.background),
    color,
    borderColor: variant === "outline" ? color : variant === "solid" ? readColor(fields.background, base.borderColor) : textColor,
    borderWidth: variant === "outline" ? 2 : 0,
    newTab: fields.target === "new_tab"
  };
};
