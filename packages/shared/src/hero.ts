/**
 * The hero crop model, in one place.
 *
 * A hero band with a height fixed in pixels cannot stay honest as the viewport
 * widens: the frame keeps stretching sideways while its height stands still,
 * so width/height climbs past the photo's own ratio and `object-cover` answers
 * by slicing the top and bottom. Measured on a 1672x941 (16:9) hero at the
 * `standard` band, that cost 14% of the picture at 1280px and 43% at 1920px,
 * still climbing on an ultrawide.
 *
 * `heroBandMaxAspect` is the fix: the widest each band is ever allowed to get.
 * The storefront turns these into `min-height: calc(100vw/N)` floors (via its
 * Tailwind config, so the class names stay static for the JIT), and the admin
 * uses the same numbers to tell a merchant how much of their photo a band will
 * trim. Both read this module, so the warning shown in the CMS and the CSS
 * that actually runs cannot drift apart.
 */
export const heroBandMaxAspect = {
  compact: 2.6,
  standard: 2.2,
  tall: 1.95
} as const;

/** Tallest each band reaches from its own pixel heights (the `2xl` step). */
export const heroBandPixelHeight = {
  compact: 540,
  standard: 720,
  tall: 820
} as const;

/**
 * `screen` means "as tall as the screen", so it gets no width-derived floor —
 * one would push it past the viewport and stop it being what it says. This is
 * the height it settles at on a large desktop, used only to predict its crop.
 */
export const heroScreenBandHeight = 860;

/**
 * The viewport the crop warning reports against: a common large desktop, where
 * the mismatch is worst and the merchant editing on a laptop is least likely
 * to notice it.
 */
export const cropReferenceWidth = 1920;

export type HeroCropInput = {
  heroSize: string;
  imageWidth?: number | null;
  imageHeight?: number | null;
};

/**
 * How much of the photo a band trims at `cropReferenceWidth`, as a percentage.
 *
 * Reproduces what the browser does rather than approximating it: the frame's
 * height is whichever is greater of the band's fixed pixel height and its
 * crop-ceiling floor, and `object-cover` then discards whatever no longer fits
 * once the frame and image ratios disagree.
 *
 * Returns 0 when nothing is lost, and null when the answer isn't knowable or
 * doesn't apply — "adapt" takes the image's own ratio so it never crops by
 * construction, and an image whose dimensions were never recorded can't be
 * reasoned about at all.
 */
export const heroCropPercent = ({ heroSize, imageWidth, imageHeight }: HeroCropInput): number | null => {
  if (heroSize === "adapt") return null;
  if (!imageWidth || !imageHeight) return null;

  const frameHeight =
    heroSize === "screen"
      ? heroScreenBandHeight
      : Math.max(
          heroBandPixelHeight[heroSize as keyof typeof heroBandPixelHeight] ?? 0,
          cropReferenceWidth /
            (heroBandMaxAspect[heroSize as keyof typeof heroBandMaxAspect] ?? Number.POSITIVE_INFINITY)
        );

  if (!Number.isFinite(frameHeight) || frameHeight <= 0) return null;

  const frameAspect = cropReferenceWidth / frameHeight;
  const imageAspect = imageWidth / imageHeight;
  const visible = frameAspect > imageAspect ? imageAspect / frameAspect : frameAspect / imageAspect;
  return Math.max(0, Math.round((1 - visible) * 100));
};
