import type { LegacyBannerFields, LegacyHeroFields, LegacySliderFields, LegacySplitFields } from "@shoppilot/shared";

/** The hero layouts a store can show. "video" is the old video hero; new ones are Text Over Image with a video behind. */
export type HeroStyle = "background_image" | "split_layout" | "designed_banner" | "slider" | "video";

/** The hero as the store keeps it. A builder that was never used before starts from these fields. */
export type StoredHero = Omit<LegacyHeroFields, "heroStyle"> & LegacySplitFields & LegacyBannerFields & LegacySliderFields & { heroStyle?: HeroStyle; badgeText?: string };

export type HeroSectionResponse = { hero: StoredHero };
