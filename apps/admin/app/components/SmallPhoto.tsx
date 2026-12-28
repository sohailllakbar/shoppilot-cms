import { optimizeImageUrl } from "@shoppilot/shared";
import { ImageOff } from "lucide-react";

/** A photo in a list. It asks for a small file: the original of a phone photo is a hundred times bigger. */
export function SmallPhoto({ src, className = "h-14 w-11 rounded-lg" }: { src: string | undefined; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={optimizeImageUrl(src, 200)} alt="" loading="lazy" decoding="async" className={`shrink-0 bg-zinc-900 object-cover ${className}`} />;
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center bg-zinc-900 text-zinc-500 ${className}`}><ImageOff className="h-4 w-4" /></span>;
}
