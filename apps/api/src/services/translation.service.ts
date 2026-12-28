import { requireStoreId } from "../context/tenant-context.js";
import { AnnouncementBarSettingsModel, AnnouncementItemModel } from "../models/announcementBar.model.js";
import { ArticleModel } from "../models/article.model.js";
import { BannerModel } from "../models/banner.model.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { FAQModel } from "../models/faq.model.js";
import { FinderModel } from "../models/finder.model.js";
import { NavigationItemModel } from "../models/navigation.model.js";
import { OfferModel } from "../models/offer.model.js";
import { PageModel } from "../models/page.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";
import { SaleModel } from "../models/sale.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ShippingZoneModel } from "../models/shippingZone.model.js";
import { TranslationModel, type translationWriters } from "../models/translation.model.js";
import { ApiError } from "../utils/api-error.js";
import { readLanguage, secondLanguageOf, type ShopLanguage } from "../utils/shop-language.js";
import { needsWriting, textKey, textsOf } from "../utils/shop-texts.js";
import type { ListTranslationsQuery, SaveTranslationsInput } from "../validations/translation.validation.js";
import { getPublicHeroSection } from "./heroSection.service.js";
import { isTranslatorReady, writeTranslations } from "./translator.service.js";

type Part = { where: string; record: unknown };

export const textKinds = ["home", "menu", "products", "groups", "pages", "questions", "offers", "shop"] as const;
export type TextKind = (typeof textKinds)[number];

/** Where the texts of each kind are, in the order an owner would look for them. */
const readers: Record<TextKind, () => Promise<Part[]>> = {
  home: async () => {
    const [{ hero }, sections, banners, news, bar] = await Promise.all([
      getPublicHeroSection("home"),
      PageSectionModel.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
      BannerModel.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
      AnnouncementItemModel.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
      AnnouncementBarSettingsModel.findOne().select("countdownLabel").lean()
    ]);
    return [
      ...[...news, bar].map((record) => ({ where: "Announcement bar", record })),
      { where: "Top of the home page", record: hero },
      ...sections.map((record) => ({ where: record.title || "Home page", record })),
      ...banners.map((record) => ({ where: record.title || "Banner", record }))
    ];
  },
  menu: async () => (await NavigationItemModel.find({ isActive: true }).sort({ location: 1, sortOrder: 1 }).lean()).map((record) => ({ where: record.location === "footer" ? "Menu at the bottom" : "Menu at the top", record })),
  products: async () => (await ProductModel.find().select("name shortDescription description sizes colors tags options attributes personalText photoStory beforeAfter").sort({ isActive: -1, createdAt: -1 }).lean()).map((record) => ({ where: record.name, record })),
  groups: async () => {
    const [categories, collections] = await Promise.all([
      CategoryModel.find().select("name description sizeChart").sort({ sortOrder: 1 }).lean(),
      CollectionModel.find().select("name description metaTitle metaDescription").sort({ sortOrder: 1 }).lean()
    ]);
    return [...categories, ...collections].map((record) => ({ where: record.name, record }));
  },
  pages: async () => {
    const fields = "title excerpt content metaTitle metaDescription";
    const [pages, articles] = await Promise.all([
      PageModel.find({ status: "published" }).select(fields).sort({ sortOrder: 1 }).lean(),
      ArticleModel.find({ status: "published" }).select(`${fields} topic`).sort({ publishedAt: -1 }).lean()
    ]);
    return [...pages, ...articles].map((record) => ({ where: record.title, record }));
  },
  questions: async () => (await FAQModel.find({ isActive: true }).select("question answer").sort({ sortOrder: 1 }).lean()).map((record) => ({ where: record.question, record })),
  offers: async () => {
    const [offers, sales, finder] = await Promise.all([OfferModel.find().select("name").sort({ createdAt: -1 }).lean(), SaleModel.find().select("name").sort({ createdAt: -1 }).lean(), FinderModel.findOne().lean()]);
    return [...offers.map((record) => ({ where: "Offer", record })), ...sales.map((record) => ({ where: "Sale", record })), { where: "Help to choose", record: finder }];
  },
  shop: async () => {
    const [settings, zones] = await Promise.all([SettingsModel.findOne().lean(), ShippingZoneModel.find({ isActive: true }).select("cities estimatedDeliveryDays").sort({ sortOrder: 1 }).lean()]);
    return [{ where: "Your shop", record: settings }, ...zones.map((record) => ({ where: "Delivery", record }))];
  }
};

type FoundText = { key: string; where: string; field: string; source: string };

/** Each text of a kind once, also when ten products say "Cotton". */
const readTexts = async (kind: TextKind, language: ShopLanguage): Promise<FoundText[]> => {
  const found = new Map<string, FoundText>();
  for (const { where, record } of await readers[kind]()) {
    for (const { field, text } of textsOf(record)) {
      if (!needsWriting(text, language)) continue;
      const key = textKey(text);
      if (!found.has(key)) found.set(key, { key, where, field, source: text });
    }
  }
  return [...found.values()];
};

const readLanguages = async () => {
  const settings = await SettingsModel.findOne().select("language secondLanguage").lean();
  return { first: readLanguage(settings?.language) ?? "en", language: secondLanguageOf(settings) };
};

const requireSecondLanguage = async () => {
  const { language } = await readLanguages();
  if (!language) throw new ApiError(400, "Choose a second language first, under Settings, Languages.");
  return language;
};

const readDoneKeys = async (language: ShopLanguage) => new Set(await TranslationModel.find({ language }).distinct("key"));

/** How much is written, for each part of the shop. */
export const getTranslationSummary = async () => {
  const { first, language } = await readLanguages();
  if (!language) return { first, language, isAiReady: isTranslatorReady(), total: 0, done: 0, kinds: [] };
  const done = await readDoneKeys(language);
  // "Cotton" can be a detail of a product and a category. It is one text to write, and stands in both lists.
  const all = new Set<string>();
  const kinds = await Promise.all(
    textKinds.map(async (kind) => {
      const texts = await readTexts(kind, language);
      for (const { key } of texts) all.add(key);
      return { kind, total: texts.length, done: texts.filter(({ key }) => done.has(key)).length };
    })
  );
  return { first, language, isAiReady: isTranslatorReady(), total: all.size, done: [...all].filter((key) => done.has(key)).length, kinds };
};

export const listTranslations = async ({ kind, show, search, page, limit }: ListTranslationsQuery) => {
  const language = await requireSecondLanguage();
  const [texts, done] = await Promise.all([readTexts(kind, language), readDoneKeys(language)]);
  const wanted = search.toLowerCase();
  const matching = texts.filter(({ key, source, where }) => (show === "all" || done.has(key) === (show === "done")) && (!wanted || `${where}\n${source}`.toLowerCase().includes(wanted)));
  const shown = matching.slice((page - 1) * limit, page * limit);
  const written = new Map((await TranslationModel.find({ language, key: { $in: shown.map(({ key }) => key) } }).select("key text by").lean()).map((each) => [each.key, each]));
  return {
    language,
    items: shown.map((text) => ({ ...text, text: written.get(text.key)?.text ?? "", by: written.get(text.key)?.by ?? null })),
    pagination: { page, limit, total: matching.length, totalPages: Math.ceil(matching.length / limit) }
  };
};

type Written = { source: string; text: string };

const save = async (language: ShopLanguage, items: Written[], by: (typeof translationWriters)[number]) => {
  if (!items.length) return;
  const storeId = requireStoreId();
  await TranslationModel.bulkWrite(
    items.map(({ source, text }) => {
      const filter = { storeId, language, key: textKey(source) };
      if (!text.trim()) return { deleteOne: { filter } };
      // Somebody may have written it while the assistant was busy.
      const update = by === "ai" ? { $setOnInsert: { source, text, by } } : { $set: { source, text, by } };
      return { updateOne: { filter, update, upsert: true } };
    }),
    { ordered: false }
  );
};

/** An empty text takes the translation away, and the shop shows the first language there again. */
export const saveTranslations = async ({ items, by }: SaveTranslationsInput) => {
  await save(await requireSecondLanguage(), items, by);
  return { saved: items.length };
};

const mostTexts = 40;
const mostLetters = 6000;
/** A page this long is a job for a person, or for several visits. */
const longestText = 12_000;

/** The assistant writes the next missing texts. The admin asks again until nothing is left, so an owner sees it move and can stop it. */
export const writeMissingTranslations = async (kinds: readonly TextKind[] = textKinds) => {
  const language = await requireSecondLanguage();
  const done = await readDoneKeys(language);
  const missing = new Map<string, FoundText>();
  for (const kind of kinds) for (const text of await readTexts(kind, language)) if (!done.has(text.key)) missing.set(text.key, text);

  const next: FoundText[] = [];
  let letters = 0;
  for (const text of missing.values()) {
    if (text.source.length > longestText || (next.length && letters + text.source.length > mostLetters)) continue;
    letters += text.source.length;
    if (next.push(text) >= mostTexts) break;
  }
  if (!next.length) return { written: 0, left: missing.size };

  const settings = await SettingsModel.findOne().select("storeName storeType").lean();
  const written = await writeTranslations({ language, shop: { name: settings?.storeName ?? "", type: settings?.storeType ?? "clothes" }, texts: next.map(({ field, where, source }) => ({ field, where, source })) });
  await save(language, written, "ai");
  return { written: written.length, left: missing.size - written.length };
};
