import { responsiveImage } from "@shoppilot/shared";
import { useState, type ImgHTMLAttributes } from "react";
import { noPhotoImage } from "../lib/storefront";

type StorePhotoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "onError"> & {
  src?: string | null;
  alt: string;
  /** Sizes to offer the browser. Leave out to load the photo as it is. */
  widths?: readonly number[];
  defaultWidth?: number;
};

/**
 * A photo of something the store sells. With no photo, or one that does not load, it shows a
 * neutral picture. Never a stock photo: a shopper would take that for the real thing.
 */
export function StorePhoto({ src, alt, widths, defaultWidth = 640, ...rest }: StorePhotoProps) {
  const [failed, setFailed] = useState("");
  const url = src && src !== failed ? src : noPhotoImage;
  const source = widths ? responsiveImage(url, widths, defaultWidth) : { src: url };

  return <img {...rest} {...source} alt={alt} onError={url === noPhotoImage ? undefined : () => setFailed(url)} />;
}
