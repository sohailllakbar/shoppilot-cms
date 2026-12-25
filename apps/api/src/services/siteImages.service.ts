import { BannerModel } from "../models/banner.model.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { HeroSectionModel } from "../models/heroSection.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";

/**
 * "Images already on this store's site", for the editor's image picker.
 *
 * ShopPilot has no standalone media library — uploads go straight to Cloudinary
 * under one shared folder with nothing tying a file to a store, so listing that
 * folder would show every tenant each other's photos. Instead this gathers the
 * image URLs the *current store's own records* already reference. Every model
 * below carries the tenant-scope plugin, so each query is automatically limited
 * to the requesting store.
 */

export type SiteImage = { url: string; source: string };

const perSourceLimit = 40;
const totalLimit = 120;

const isUsableUrl = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 2000 && /^https?:\/\/[^\s]+$/i.test(value);

type Collected = { url: string; source: string; at: number };

export const listSiteImages = async (): Promise<SiteImage[]> => {
  const collected: Collected[] = [];
  const add = (url: unknown, source: string, at: unknown) => {
    if (isUsableUrl(url)) collected.push({ url, source, at: at instanceof Date ? at.getTime() : 0 });
  };

  const [products, categories, collections, banners, sections, heroes] = await Promise.all([
    ProductModel.find().select("images updatedAt").sort({ updatedAt: -1 }).limit(perSourceLimit).lean(),
    CategoryModel.find().select("image updatedAt").sort({ updatedAt: -1 }).limit(perSourceLimit).lean(),
    CollectionModel.find().select("image mobileImage updatedAt").sort({ updatedAt: -1 }).limit(perSourceLimit).lean(),
    BannerModel.find().select("image mobileImage updatedAt").sort({ updatedAt: -1 }).limit(perSourceLimit).lean(),
    PageSectionModel.find().select("image updatedAt").sort({ updatedAt: -1 }).limit(perSourceLimit).lean(),
    HeroSectionModel.find().select("desktopImage tabletImage mobileImage sideImage bannerImage mobileBannerImage videoFallbackImage slides textOverImage updatedAt").limit(10).lean()
  ]);

  for (const product of products) for (const image of product.images ?? []) add(image, "Product", product.updatedAt);
  for (const category of categories) add(category.image, "Category", category.updatedAt);
  for (const collection of collections) {
    add(collection.image, "Collection", collection.updatedAt);
    add(collection.mobileImage, "Collection", collection.updatedAt);
  }
  for (const banner of banners) {
    add(banner.image, "Banner", banner.updatedAt);
    add(banner.mobileImage, "Banner", banner.updatedAt);
  }
  for (const section of sections) add(section.image, "Page section", section.updatedAt);

  for (const hero of heroes) {
    const at = hero.updatedAt;
    for (const image of [hero.desktopImage, hero.tabletImage, hero.mobileImage, hero.sideImage, hero.bannerImage, hero.mobileBannerImage, hero.videoFallbackImage]) {
      add(image, "Hero", at);
    }
    for (const slide of hero.slides ?? []) {
      add(slide.desktopImage, "Hero slide", at);
      add(slide.mobileImage, "Hero slide", at);
    }
    const stored = (hero.textOverImage ?? {}) as {
      draft?: { background?: { images?: Record<string, { url?: string } | null> } } | null;
      published?: { background?: { images?: Record<string, { url?: string } | null> } } | null;
    };
    for (const config of [stored.draft, stored.published]) {
      for (const image of Object.values(config?.background?.images ?? {})) add(image?.url, "Hero", at);
    }
  }

  // Newest first, one entry per URL.
  const seen = new Set<string>();
  return collected
    .sort((a, b) => b.at - a.at)
    .filter((entry) => (seen.has(entry.url) ? false : (seen.add(entry.url), true)))
    .slice(0, totalLimit)
    .map(({ url, source }) => ({ url, source }));
};
