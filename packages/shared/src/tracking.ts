export type TrackingIds = { metaPixelId: string; tiktokPixelId: string; googleAnalyticsId: string };
export type TrackingSettings = Partial<TrackingIds> & { askBeforeTracking?: boolean };

// The number itself, or the place of it in the code that each company gives you to copy.
const patterns: Record<keyof TrackingIds, RegExp[]> = {
  metaPixelId: [/^\s*(\d{10,20})\s*$/, /fbq\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/, /facebook\.com\/tr\?id=(\d{10,20})/],
  tiktokPixelId: [/^\s*([A-Z0-9]{15,30})\s*$/i, /ttq\.load\(\s*['"]([A-Z0-9]{15,30})['"]/i],
  googleAnalyticsId: [/^\s*(G-[A-Z0-9]{6,14})\s*$/i, /[?&]id=(G-[A-Z0-9]{6,14})/i, /gtag\(\s*['"]config['"]\s*,\s*['"](G-[A-Z0-9]{6,14})['"]/i]
};

/** The id in what an owner typed or pasted. Empty when there is none, so nothing strange ever ends up in a page. */
export const readTrackingId = (kind: keyof TrackingIds, text: string | null | undefined): string => {
  for (const pattern of patterns[kind]) {
    const id = text?.match(pattern)?.[1];
    if (id) return kind === "metaPixelId" ? id : id.toUpperCase();
  }
  return "";
};

export const readTrackingIds = (settings: Partial<TrackingIds>): TrackingIds => ({
  metaPixelId: readTrackingId("metaPixelId", settings.metaPixelId),
  tiktokPixelId: readTrackingId("tiktokPixelId", settings.tiktokPixelId),
  googleAnalyticsId: readTrackingId("googleAnalyticsId", settings.googleAnalyticsId)
});
