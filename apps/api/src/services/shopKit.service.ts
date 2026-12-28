import { Types } from "mongoose";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { FAQModel } from "../models/faq.model.js";
import { NavigationItemModel } from "../models/navigation.model.js";
import { PageModel } from "../models/page.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { slugify } from "../shopKits/parts.js";
import { categoryFields, heroOf, homeSections, menuLinks, productFields } from "../shopKits/records.js";
import type { KitCollection, ShopKit } from "../shopKits/types.js";
import { publishSplit } from "./heroSplit.service.js";
import { publishTextOverImage } from "./heroTextOverImage.service.js";
import { getStoreSettings } from "./settings.service.js";

/**
 * Fills an empty shop with everything its trade needs: look, categories with size charts, products,
 * collections, home page, menu, pages and questions. It runs as the store it fills, like every request.
 */
export const fillShop = async (kit: ShopKit, options: { ownerId: string; sku?: string; /** Marked as samples, which the owner can take away together. */ areSamples?: boolean; /** Pages and questions that the shop has already, by their address. They stay. */ has?: { pages: string[]; questions: string[] }; /** Between two products, so that "newest first" has an order. */ minutesApart?: number; sale?: KitCollection }) => {
  const { ownerId, sku, areSamples = false, minutesApart = 1, sale, has = { pages: [], questions: [] } } = options;
  const userId = new Types.ObjectId(ownerId);
  const by = { createdBy: userId, updatedBy: userId };
  await getStoreSettings();

  const [categories] = await Promise.all([
    CategoryModel.create(kit.categories.map((category, sortOrder) => ({ ...categoryFields(category, sortOrder), ...by }))),
    SettingsModel.updateOne(
      {},
      {
        storeType: kit.type,
        storeLook: kit.look,
        primaryColor: kit.colours.primary,
        secondaryColor: kit.colours.secondary,
        storeTagline: kit.tagline,
        storeDescription: kit.description,
        metaDescription: kit.metaDescription
      }
    )
  ]);

  const ids = new Map(kit.products.map((product) => [product.name, new Types.ObjectId()]));
  const idOf = (name: string) => ids.get(name)!.toString();
  const now = Date.now();
  const products = await ProductModel.create(
    kit.products.map((product, index) => ({
      _id: ids.get(product.name)!,
      ...productFields(kit, product, index, sku),
      ...(areSamples ? { isSample: true } : {}),
      category: categories[kit.categories.findIndex((category) => category.key === product.category)]!._id,
      goesWith: (product.goesWith ?? []).map((name) => ids.get(name)!),
      // The last one in the list is the newest.
      createdAt: new Date(now - (kit.products.length - index) * minutesApart * 60_000),
      ...by
    }))
  );

  const hero = heroOf(kit);
  const [collections] = await Promise.all([
    CollectionModel.create([...kit.collections, ...(sale ? [sale] : [])].map(({ products: names, ...collection }, sortOrder) => ({ ...collection, sourceType: "manual" as const, linkedProducts: names.map(idOf), sortOrder, ...by }))),
    hero.style === "split" ? publishSplit("home", hero.config, ownerId) : publishTextOverImage("home", hero.config, ownerId),
    PageSectionModel.create(homeSections(kit, idOf).map((section) => ({ ...section, ...by }))),
    PageModel.create(kit.pages.filter(({ slug }) => !has.pages.includes(slug)).map((page) => ({ ...page, status: "published" as const, ...by }))),
    NavigationItemModel.create(menuLinks(kit, sale).map((link) => ({ ...link, ...by }))),
    FAQModel.create(kit.faqs.filter(([question]) => !has.questions.includes(slugify(question))).map(([question, answer, category], sortOrder) => ({ question, answer, category, slug: slugify(question), sortOrder, ...by })))
  ]);

  return { categories, products, collections, idOf };
};
