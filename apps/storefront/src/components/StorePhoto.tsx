import { optimizeImageUrl, responsiveImage } from "@shoppilot/shared";
import { useState, type ImgHTMLAttributes } from "react";
import { noPhotoImage } from "../lib/storefront";

/** For a card in a grid or a row. Newer browsers measure a card that loads later themselves ("auto"). */
export const cardPhoto = { widths: [320, 480, 640, 800, 1000], defaultWidth: 640, sizes: "auto, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 45vw" };

type StorePhotoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "onError"> & {
  src?: string | null;
  alt: string;
  /** The files to offer, with `sizes` for how wide it is on the screen. Left out, it is a small picture beside some text. */
  widths?: readonly number[];
  defaultWidth?: number;
};

/**
 * A photo of something the store sells. With no photo, or one that does not load, it shows a
 * neutral picture. Never a stock photo: a shopper would take that for the real thing.
 */
export function StorePhoto({ src, alt, widths = [160, 320, 480], defaultWidth = 320, sizes = "128px", ...rest }: StorePhotoProps) {
  const [failed, setFailed] = useState("");
  const url = src && src !== failed ? src : noPhotoImage;
  const source = responsiveImage(url, widths, defaultWidth);

  const canFail = url !== noPhotoImage;
  // The server draws the first page, so a photo can fail before the app is there to hear of it.
  const checkEarlyFailure = (image: HTMLImageElement | null) => {
    if (canFail && image?.complete && image.currentSrc && !image.naturalWidth) setFailed(url);
  };

  return <img {...rest} {...source} sizes={sizes} alt={alt} ref={checkEarlyFailure} onError={canFail ? () => setFailed(url) : undefined} />;
}

type WidePhotoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> & {
  src: string;
  alt: string;
  /** The store's own picture for phones, when it has one. */
  phoneSrc?: string;
  pictureClassName?: string;
};

const wideWidths = [480, 768, 1080, 1440, 1920, 2560];

/** A photo across the page. Every screen loads the size it needs, never the original upload. */
export function WidePhoto({ src, phoneSrc, sizes = "100vw", pictureClassName, ...rest }: WidePhotoProps) {
  const phone = phoneSrc && phoneSrc !== src ? responsiveImage(phoneSrc, wideWidths, 768) : null;

  return (
    <picture className={pictureClassName}>
      {phone ? <source media="(max-width: 639px)" srcSet={phone.srcSet ?? phone.src} sizes={sizes} /> : null}
      <img {...rest} {...responsiveImage(src, wideWidths, 1440)} sizes={sizes} />
    </picture>
  );
}

/** The store's logo is never wider than 224px, however large the file is that the owner uploaded. */
export const logoSource = (logo: string) => optimizeImageUrl(logo, 480);
