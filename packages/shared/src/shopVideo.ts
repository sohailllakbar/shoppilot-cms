import { isVideoUrl } from "./heroTextOverImage/normalize";

/** A video a shopper can watch in the store: a file, or the player of the site it is on. */
export type ShopVideo = { kind: "file" | "player"; src: string; site: "" | "YouTube" | "TikTok" | "Instagram" };

/**
 * Reads the link an owner copied from YouTube, TikTok or Instagram, or the address of a video file.
 * Null when the store cannot play it. Short links from the TikTok app do not say which video they
 * mean, so they are not accepted.
 */
export const readShopVideo = (link: string): ShopVideo | null => {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (isVideoUrl(url.href)) return { kind: "file", src: url.href, site: "" };

  const site = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  const after = (...names: string[]) => parts[parts.findIndex((part) => names.includes(part)) + 1] ?? "";

  if (site === "youtu.be" || site === "youtube.com") {
    const id = site === "youtu.be" ? (parts[0] ?? "") : (url.searchParams.get("v") ?? after("shorts", "embed", "live"));
    return /^[\w-]{11}$/.test(id) ? { kind: "player", src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`, site: "YouTube" } : null;
  }
  if (site === "tiktok.com") {
    const id = after("video");
    return /^\d{10,25}$/.test(id) ? { kind: "player", src: `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0`, site: "TikTok" } : null;
  }
  if (site === "instagram.com") {
    const id = after("reel", "reels", "p", "tv");
    return parts.length > 1 && /^[\w-]{5,30}$/.test(id) ? { kind: "player", src: `https://www.instagram.com/reel/${id}/embed/`, site: "Instagram" } : null;
  }
  return null;
};
