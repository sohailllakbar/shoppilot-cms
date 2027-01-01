import { say } from "../words";

/**
 * Which Split styles suit a photo. Pure arithmetic on a few averages the admin
 * reads from the picture (it never leaves the browser), so the result is a
 * suggestion the merchant can ignore, not a decision made for them.
 */
export type PhotoMood = {
  /** Average brightness, 0 (black) to 1 (white). */
  luminance: number;
  /** Average colour intensity, 0 (grey) to 1 (vivid). */
  saturation: number;
  /** Average hue in degrees, 0–360. */
  hue: number;
};

export type StyleRecommendation = { id: string; reason: string };

const between = (hue: number, from: number, to: number) => hue >= from && hue <= to;

/** Up to two styles, best first. Ids match `splitStylePresets`. */
export const recommendSplitStyles = (mood: PhotoMood): StyleRecommendation[] => {
  const { luminance, saturation, hue } = mood;
  const picks: StyleRecommendation[] = [];
  const add = (id: string, reason: string) => {
    if (!picks.some((pick) => pick.id === id)) picks.push({ id, reason });
  };

  if (luminance < 0.34) add("midnight_luxe", "Your photo is dark and rich");
  if (saturation > 0.5) add("streetwear_bold", say("Strong colours suit a bold look"));
  if (saturation > 0.5 && (between(hue, 345, 360) || between(hue, 0, 20))) add("sale_spotlight", "Red tones suit a sale");
  if (between(hue, 75, 170) && saturation > 0.12) add("sage_natural", "Green tones suit a natural look");
  if ((between(hue, 300, 360) || between(hue, 0, 40)) && luminance > 0.5 && saturation > 0.15 && saturation < 0.5) add("blush_boutique", "Soft warm tones suit blush");
  if (luminance > 0.62 && saturation < 0.3) add("minimal_clean", "A bright, light photo suits a clean look");
  add("editorial_ivory", "A safe, elegant choice for most photos");
  add("centered_statement", say("A calm, centred statement"));

  return picks.slice(0, 2);
};
