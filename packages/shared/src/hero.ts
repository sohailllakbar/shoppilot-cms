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
 * Tailwind config, so the class names stay static for the JIT). Only heroes
 * saved in the first editor use these bands; the builders bring their own sizes.
 */
export const heroBandMaxAspect = {
  compact: 2.6,
  standard: 2.2,
  tall: 1.95
} as const;
