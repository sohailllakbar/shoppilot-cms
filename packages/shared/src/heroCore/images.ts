import { isInternalPath } from "./links";
import type { HeroDevice, HeroImage } from "./types";

/** Images are references to hosted files, never inline data. */
export const isAllowedImageUrl = (value: string): boolean =>
  value.length <= 2000 && (isInternalPath(value) || /^https?:\/\/[^\s]+$/i.test(value));

export const heroSrcSetWidths = [480, 768, 1080, 1440, 1920, 2560] as const;

const cloudinaryUpload = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/i;
const transformationSegment = /^(?:[a-z]{1,3}_[^,/]+,?)+$/i;

/**
 * Resizes where the image host supports it, so a phone is never sent a
 * 2560px photograph: Cloudinary gets `f_auto,q_auto,c_limit,w_N` (modern
 * format, sensible quality, never upscaled) and Unsplash its `w` parameter.
 * Any other URL is returned unchanged — correct, just not resized.
 */
export const optimizeImageUrl = (url: string, width: number): string => {
  const cloudinary = cloudinaryUpload.exec(url);
  if (cloudinary) {
    const [, prefix = "", rest = ""] = cloudinary;
    const firstSegment = rest.split("/")[0] ?? "";
    if (transformationSegment.test(firstSegment)) return url;
    return `${prefix}f_auto,q_auto,c_limit,w_${width}/${rest}`;
  }

  if (/^https:\/\/images\.unsplash\.com\//i.test(url)) {
    try {
      const parsed = new URL(url);
      parsed.searchParams.set("w", String(width));
      parsed.searchParams.set("auto", "format");
      if (!parsed.searchParams.has("q")) parsed.searchParams.set("q", "80");
      return parsed.toString();
    } catch {
      return url;
    }
  }

  return url;
};

/**
 * `src` + `srcSet` for a plain image URL shown at several widths. Hosts that can't
 * resize (or local paths) get just the original, which is correct, only larger.
 */
export const responsiveImage = (url: string, widths: readonly number[], defaultWidth: number): { src: string; srcSet?: string } => {
  if (!url || !canResizeImage(url)) return { src: url };
  return { src: optimizeImageUrl(url, defaultWidth), srcSet: widths.map((w) => `${optimizeImageUrl(url, w)} ${w}w`).join(", ") };
};

/** True when `optimizeImageUrl` can actually produce different widths for this URL. */
export const canResizeImage = (url: string): boolean => optimizeImageUrl(url, 480) !== url;

export const imageSrcSet = (image: HeroImage): string | undefined => {
  if (!canResizeImage(image.url)) return undefined;
  const widths = heroSrcSetWidths.filter((w) => !image.width || w <= image.width);
  if (image.width && !widths.includes(image.width as (typeof heroSrcSetWidths)[number])) {
    widths.push(image.width as (typeof heroSrcSetWidths)[number]);
  }
  const list = widths.length ? widths : [heroSrcSetWidths[0]];
  return list.map((w) => `${optimizeImageUrl(image.url, w)} ${w}w`).join(", ");
};

/**
 * Which uploaded file a device shows. Tablet and mobile fall back to the base
 * (desktop) image, not to each other: their crops are different shapes, so
 * "the mobile photo, else the tablet one" would hand a phone a landscape
 * crop it was never meant to show.
 */
export const pickImageForDevice = (
  images: { desktop: HeroImage | null; tablet: HeroImage | null; mobile: HeroImage | null },
  device: HeroDevice
): HeroImage | null => {
  const { desktop, tablet, mobile } = images;
  if (device === "mobile") return mobile ?? desktop;
  if (device === "tablet") return tablet ?? desktop;
  return desktop;
};

/**
 * Roughly how much of the photo is cut off when it fills a frame of the given
 * size with `object-fit: cover`. Used by the editor's crop hint.
 */
export const coverCropPercent = (frame: { width: number; height: number }, image: { width: number; height: number }): number => {
  if (!frame.width || !frame.height || !image.width || !image.height) return 0;
  const frameAspect = frame.width / frame.height;
  const imageAspect = image.width / image.height;
  const visible = frameAspect > imageAspect ? imageAspect / frameAspect : frameAspect / imageAspect;
  return Math.max(0, Math.round((1 - visible) * 100));
};
