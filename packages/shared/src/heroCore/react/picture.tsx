import { imageSrcSet, optimizeImageUrl, pickImageForDevice } from "../images";
import { heroBreakpoints } from "../options";
import type { HeroDevice, HeroImage } from "../types";

const mediaMobile = `(max-width: ${heroBreakpoints.mobileBelow - 0.02}px)`;
const mediaTablet = `(max-width: ${heroBreakpoints.tabletBelow - 0.02}px)`;

/**
 * A hero photo with a version for each device. The real site lets the browser
 * choose with `<picture>` (a phone is never sent the 2560px desktop file, and
 * sizes are generated where the image host supports it); the editor preview
 * passes `previewDevice`, because a browser can't evaluate those media queries
 * against a simulated phone width.
 *
 * `sizes` says how wide the photo is on screen so the browser picks the right
 * file: `100vw` for a full-bleed photo, less for one that shares the row.
 * `eager` marks the photo as the page's most important image (the first thing
 * on the screen) so it is requested early and with high priority.
 */
export function PictureSet({
  images,
  previewDevice,
  altText,
  imgClassName,
  sizes = "100vw",
  baseWidth = 1920,
  eager = true
}: {
  images: { desktop: HeroImage | null; tablet: HeroImage | null; mobile: HeroImage | null };
  previewDevice?: HeroDevice;
  altText: string;
  imgClassName: string;
  sizes?: string;
  baseWidth?: number;
  eager?: boolean;
}) {
  const renderImg = (image: HeroImage) => (
    <img
      className={imgClassName}
      src={optimizeImageUrl(image.url, baseWidth)}
      srcSet={imageSrcSet(image)}
      sizes={sizes}
      alt={altText}
      width={image.width || undefined}
      height={image.height || undefined}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
    />
  );

  if (previewDevice) {
    const image = pickImageForDevice(images, previewDevice);
    return image ? <picture key={image.url}>{renderImg(image)}</picture> : null;
  }

  const desktop = pickImageForDevice(images, "desktop");
  if (!desktop) return null;
  const tablet = pickImageForDevice(images, "tablet") ?? desktop;
  const mobile = pickImageForDevice(images, "mobile") ?? desktop;

  return (
    <picture>
      {mobile.url !== tablet.url ? <source media={mediaMobile} srcSet={imageSrcSet(mobile) ?? mobile.url} sizes={sizes} width={mobile.width || undefined} height={mobile.height || undefined} /> : null}
      {tablet.url !== desktop.url ? <source media={mediaTablet} srcSet={imageSrcSet(tablet) ?? tablet.url} sizes={sizes} width={tablet.width || undefined} height={tablet.height || undefined} /> : null}
      {renderImg(desktop)}
    </picture>
  );
}
