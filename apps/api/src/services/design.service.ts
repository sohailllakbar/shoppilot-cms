import { Types } from "mongoose";
import { requireStoreId } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { DesignBackupModel, type DesignBackup } from "../models/designBackup.model.js";
import { FAQModel } from "../models/faq.model.js";
import { HeroSectionModel } from "../models/heroSection.model.js";
import { NavigationItemModel } from "../models/navigation.model.js";
import { PageModel } from "../models/page.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel, type StoreTypeId } from "../models/settings.model.js";
import { addressesOf, claimsOf, designFor, type OwnShop } from "../shopKits/forShop.js";
import { shopKits } from "../shopKits/index.js";
import { slugify } from "../shopKits/parts.js";
import { kitIn, kitInAllPlaces } from "../shopKits/kitIn.js";
import { placeOf } from "../shopKits/places.js";
import { categoryFields, heroOf, homeSections, menuLinks, productFields } from "../shopKits/records.js";
import type { KitHero, ShopKit } from "../shopKits/types.js";
import { ApiError } from "../utils/api-error.js";
import { onSaleFilter } from "../utils/catalog-filters.js";
import { readTriedDesign, signTriedDesign } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";
import type { ChooseDesignInput } from "../validations/design.validation.js";
import { defaultHero, publicHero } from "./heroSection.service.js";
import { publishSplit, splitAsLive } from "./heroSplit.service.js";
import { publishTextOverImage, textOverImageAsLive } from "./heroTextOverImage.service.js";
import { listShopKits } from "./openShop.service.js";
import { withProducts } from "./pageSection.service.js";
import { removeSampleProducts } from "./sampleProducts.service.js";
import { defaultSettings, getStoreSettings } from "./settings.service.js";
import { fillShop } from "./shopKit.service.js";

const keptBackups = 5;
const homePage = { pageKey: "home" };
const settingNames = ["storeType", "storeLook", "primaryColor", "secondaryColor", "storeTagline", "storeDescription", "metaDescription"] as const;

type Row = Record<string, unknown> & { _id: Types.ObjectId };
type Saved = { settings: Record<string, unknown>; heroes: Row[]; sections: Row[]; menu: Row[] };
type Resting = { ids: Types.ObjectId[]; renamed: Array<{ _id: Types.ObjectId; slug: string }> };
type Away = Partial<Record<"products" | "categories" | "collections", Resting>>;
type Backup = Pick<DesignBackup, "_id" | "mode" | "type" | "createdAt"> & { saved: Saved; away?: Away };

/** What is put to rest while a sample shop is shown. Only the parts of the models that are used here. */
const catalogue = { products: ProductModel, categories: CategoryModel, collections: CollectionModel } as unknown as Record<keyof Required<Away>, typeof CategoryModel>;
const catalogueNames = Object.keys(catalogue) as Array<keyof Required<Away>>;

const busy = new Set<string>();
/** One change at a time: two quick clicks must not build two home pages. */
const oneAtATime = async <T>(work: () => Promise<T>) => {
  const storeId = requireStoreId();
  if (busy.has(storeId)) throw new ApiError(409, "The design is being changed right now. Please wait a moment.");
  busy.add(storeId);
  try {
    return await work();
  } finally {
    busy.delete(storeId);
  }
};

const newestBackup = async () => (await DesignBackupModel.findOne().sort({ createdAt: -1 }).lean()) as Backup | null;
const hasAway = (backup: Backup | null) => Object.keys(backup?.away ?? {}).length > 0;
/** The article numbers of the samples that came with this backup, so that no other sample is mistaken for one. */
const samplesOf = ({ _id }: { _id: Types.ObjectId }) => `S${_id.toString().slice(-6)}`;

const readOwnShop = async (): Promise<OwnShop> => {
  const [categories, collections, pages, questions, sale] = await Promise.all([
    CategoryModel.find({ isActive: true }).select("name slug").sort({ sortOrder: 1, createdAt: 1, _id: 1 }).lean(),
    CollectionModel.find({ isActive: true }).select("slug").lean(),
    PageModel.find().select("title slug status").sort({ sortOrder: 1, createdAt: 1 }).lean(),
    FAQModel.exists({}),
    ProductModel.exists({ isActive: true, ...onSaleFilter() })
  ]);
  return {
    categories: categories.map(({ name, slug }) => ({ name, slug })),
    collections: collections.map(({ slug }) => slug),
    pages: pages.map(({ title, slug, status }) => ({ title, slug, isHidden: status !== "published" })),
    hasQuestions: Boolean(questions),
    hasSale: Boolean(sale)
  };
};

/** Everything a design changes, exactly as it is in the database now. */
const saveOldDesign = async ({ type, mode }: ChooseDesignInput, userId: string): Promise<Backup> => {
  await getStoreSettings();
  const [settings, heroes, sections, menu] = await Promise.all([SettingsModel.findOne().select(settingNames.join(" ")).lean(), HeroSectionModel.find(homePage).lean(), PageSectionModel.find(homePage).lean(), NavigationItemModel.find().lean()]);
  const { _id: _, ...looks } = settings as unknown as Row;
  const saved = { settings: looks, heroes, sections, menu };
  return (await DesignBackupModel.create({ type, mode, saved, createdBy: userId })).toObject() as unknown as Backup;
};

const forgetOldBackups = async () => {
  const old = await DesignBackupModel.find().sort({ createdAt: -1 }).skip(keptBackups).select("_id").lean();
  if (old.length) await DesignBackupModel.deleteMany({ _id: { $in: old.map(({ _id }) => _id) } });
};

const clearOldDesign = () => Promise.all([PageSectionModel.deleteMany(homePage), NavigationItemModel.deleteMany({})]);

/** The look, home page, menu and missing pages of a kit around the shop's own products. */
const putOnDesign = async (kit: ShopKit, userId: string) => {
  const [shop, settings] = await Promise.all([readOwnShop(), getStoreSettings()]);
  const { hero, sections, menu, pages, faqs } = designFor(kit, shop);
  const by = { createdBy: new Types.ObjectId(userId), updatedBy: new Types.ObjectId(userId) };
  /** The owner's own words stay. Only empty places, and the words every new shop starts with, are filled. */
  const wordsFor = (name: "storeTagline" | "storeDescription" | "metaDescription", standard: string, words: string) => ([undefined, null, "", standard].includes(settings[name]) ? { [name]: words } : {});

  await clearOldDesign();
  await Promise.all([
    SettingsModel.updateOne(
      {},
      {
        storeType: kit.type,
        storeLook: kit.look,
        primaryColor: kit.colours.primary,
        secondaryColor: kit.colours.secondary,
        ...wordsFor("storeTagline", defaultSettings.storeTagline, kit.tagline),
        ...wordsFor("storeDescription", defaultSettings.storeDescription, kit.description),
        ...wordsFor("metaDescription", defaultSettings.storeDescription, kit.metaDescription)
      }
    ),
    hero.style === "split" ? publishSplit("home", hero.config, userId) : publishTextOverImage("home", hero.config, userId),
    PageSectionModel.create(sections.map((section) => ({ ...section, ...by }))),
    NavigationItemModel.create(menu.map((link) => ({ ...link, ...by }))),
    PageModel.create(pages.map((page) => ({ ...page, status: "published" as const, ...by }))),
    FAQModel.create(faqs.map(([question, answer, category], sortOrder) => ({ question, answer, category, slug: slugify(question), sortOrder, ...by })))
  ]);
};

/** The owner's own things rest, and give up an address that a sample needs. What is done here is written down first. */
const putAway = async (kit: ShopKit, backup: Backup) => {
  const addresses = addressesOf(kit);
  const away = Object.fromEntries(
    await Promise.all(
      catalogueNames.map(async (name): Promise<[string, Resting]> => {
        const [shown, inTheWay] = await Promise.all([catalogue[name].find({ isActive: true }).select("_id").lean(), catalogue[name].find({ slug: { $in: addresses[name] } }).select("slug").lean()]);
        return [name, { ids: shown.map(({ _id }) => _id), renamed: inTheWay.map(({ _id, slug }) => ({ _id, slug })) }];
      })
    )
  ) as Away;
  await DesignBackupModel.updateOne({ _id: backup._id }, { away });
  backup.away = away;
  await Promise.all(
    catalogueNames.map(async (name) => {
      const { ids, renamed } = away[name]!;
      await Promise.all(renamed.map(({ _id, slug }) => catalogue[name].updateOne({ _id }, { slug: `${slug}-${samplesOf(backup).toLowerCase()}` }, { timestamps: false })));
      await catalogue[name].updateMany({ _id: { $in: ids } }, { isActive: false }, { timestamps: false });
    })
  );
};

/** The owner's own products, categories and collections are shown again, under their old addresses. */
const bringBack = async (backup: Backup) => {
  await Promise.all(
    catalogueNames.map(async (name) => {
      const { ids, renamed } = backup.away?.[name] ?? { ids: [], renamed: [] };
      for (const { _id, slug } of renamed) {
        // A sample that the owner has made their own keeps everything but this address.
        await catalogue[name].updateMany({ slug, _id: { $ne: _id } }, { slug: `${slug}-${samplesOf(backup).toLowerCase()}-2` }, { timestamps: false });
        await catalogue[name].updateOne({ _id }, { slug }, { timestamps: false });
      }
      await catalogue[name].updateMany({ _id: { $in: ids } }, { isActive: true }, { timestamps: false });
    })
  );
  await DesignBackupModel.updateOne({ _id: backup._id }, { away: {} });
};

/** Everything as it was before. What the design brought goes, but nothing that somebody changed since. Safe to do twice. */
const goBackTo = async (backup: Backup) => {
  const kits = kitInAllPlaces(shopKits[backup.type as StoreTypeId]);
  const addressesFrom = (slugsOf: (kit: ShopKit) => string[]) => [...new Set(kits.flatMap(slugsOf))];
  const cameWithIt = (slugs: string[]) => ({ slug: { $in: slugs }, createdAt: { $gte: backup.createdAt }, $expr: { $eq: ["$createdAt", "$updatedAt"] } });

  if (backup.mode === "samples") {
    // Looked up first: taking the samples away empties the collections.
    const [categories, collections] = await Promise.all([CategoryModel.find(cameWithIt(addressesFrom((kit) => addressesOf(kit).categories))).select("_id").lean(), CollectionModel.find(cameWithIt(addressesFrom((kit) => addressesOf(kit).collections))).select("_id").lean()]);
    await removeSampleProducts(samplesOf(backup));
    const inUse = new Set((await ProductModel.distinct("category", { category: { $in: categories.map(({ _id }) => _id) } })).map(String));
    await Promise.all([
      CategoryModel.deleteMany({ _id: { $in: categories.map(({ _id }) => _id).filter((id) => !inUse.has(String(id))) } }),
      CollectionModel.deleteMany({ _id: { $in: collections.map(({ _id }) => _id) }, linkedProducts: { $size: 0 } })
    ]);
    await bringBack(backup);
  }

  const { settings, heroes, sections, menu } = backup.saved;
  const empty = settingNames.filter((name) => settings[name] === undefined);
  await Promise.all([clearOldDesign(), HeroSectionModel.deleteMany(homePage), PageModel.deleteMany(cameWithIt(addressesFrom(({ pages }) => pages.map(({ slug }) => slug)))), FAQModel.deleteMany(cameWithIt(addressesFrom(({ faqs }) => faqs.map(([question]) => slugify(question)))))]);
  // Straight into the database, so that every id, date and field is the old one.
  const putBack = (model: { collection: { insertMany: (rows: never[]) => Promise<unknown> } }, rows: Row[]) => (rows.length ? model.collection.insertMany(rows as never[]) : null);
  await Promise.all([
    putBack(HeroSectionModel, heroes),
    putBack(PageSectionModel, sections),
    putBack(NavigationItemModel, menu),
    SettingsModel.updateOne({}, { $set: settings, ...(empty.length ? { $unset: Object.fromEntries(empty.map((name) => [name, 1])) } : {}) })
  ]);
  await DesignBackupModel.deleteOne({ _id: backup._id });
};

/** What can be chosen, what is worn now, and whether there is a way back. */
export const listDesigns = async () => {
  const [settings, backup, products] = await Promise.all([getStoreSettings(), newestBackup(), ProductModel.countDocuments({ isActive: true, isSample: { $ne: true } })]);
  return {
    kits: listShopKits(settings.country).kits,
    storeType: settings.storeType,
    ownProducts: products,
    before: backup ? { type: backup.type, mode: backup.mode, changedAt: backup.createdAt, resting: backup.away?.products?.ids.length ?? 0 } : null
  };
};

export const chooseDesign = (input: ChooseDesignInput, userId: string) =>
  oneAtATime(async () => {
    // From one sample shop to the next leads through the shop's own design, so samples never pile up.
    const last = await newestBackup();
    if (last && hasAway(last)) await goBackTo(last);

    const kit = kitIn(shopKits[input.type], placeOf((await getStoreSettings()).country));
    const backup = await saveOldDesign(input, userId);
    try {
      if (input.mode === "samples") {
        await putAway(kit, backup);
        await clearOldDesign();
        const [pages, questions] = await Promise.all([PageModel.distinct("slug"), FAQModel.distinct("slug")]);
        await fillShop(kit, { ownerId: userId, areSamples: true, sku: samplesOf(backup), has: { pages, questions } });
      } else await putOnDesign(kit, userId);
    } catch (error) {
      await goBackTo(backup).catch((cause: unknown) => logger.error("A design stayed half on", { backupId: String(backup._id), error: cause instanceof Error ? cause.message : String(cause) }));
      throw error;
    }
    await forgetOldBackups();
    return { claims: claimsOf({ hero: heroOf(kit), sections: homeSections({ ...kit, home: kit.home.filter(({ type }) => type === "promise_line" || type === "story") }, String) }) };
  });

export const goBack = () =>
  oneAtATime(async () => {
    const backup = await newestBackup();
    if (!backup) throw new ApiError(404, "There is no earlier design to go back to.");
    await goBackTo(backup);
  });

/** The owner goes on without the samples: their own products, if they rest, are shown again. */
export const takeSamplesAway = async () => {
  const answer = await removeSampleProducts();
  const backup = await newestBackup();
  if (backup && hasAway(backup)) await bringBack(backup);
  return answer;
};

const heroToTry = (hero: KitHero) => publicHero(new HeroSectionModel({ ...defaultHero("home"), ...(hero.style === "split" ? splitAsLive(hero.config) : textOverImageAsLive(hero.config)) }));
const dressOf = ({ look, colours, type }: ShopKit) => ({ storeType: type, storeLook: look, primaryColor: colours.primary, secondaryColor: colours.secondary });

/** A link that shows the store in a design for two hours. Nothing is saved. */
export const tryDesign = ({ type, mode }: ChooseDesignInput) => ({ token: signTriedDesign({ storeId: requireStoreId(), design: type, mode }) });

/** What the store has to show in place of its own home page while a design is tried. */
export const readTry = async (token: string) => {
  const tried = readTriedDesign(token);
  if (!tried || tried.storeId !== requireStoreId() || !(tried.design in shopKits)) throw new ApiError(404, "This look at a design is over. Please open it again from the admin.");
  const kit = kitIn(shopKits[tried.design as StoreTypeId], placeOf((await getStoreSettings()).country));
  const toSection = (section: object) => new PageSectionModel(section).toObject();

  if (tried.mode !== "samples") {
    const { hero, sections, menu, faqs } = designFor(kit, await readOwnShop());
    return { dress: dressOf(kit), hero: heroToTry(hero), sections: await Promise.all(sections.map((section) => withProducts(toSection(section)))), menu, questions: faqs.length ? questionsToTry(kit) : null, shop: null };
  }

  const ids = new Map(kit.products.map(({ name }) => [name, new Types.ObjectId()]));
  const categories = kit.categories.map((category, index) => ({ key: category.key, _id: new Types.ObjectId(), ...categoryFields(category, index), coverImage: category.image, isActive: true }));
  const products = kit.products.map((product, index) => {
    const { _id, name, slug } = categories.find(({ key }) => key === product.category)!;
    return { ...new ProductModel({ _id: ids.get(product.name), ...productFields(kit, product, index), category: _id, isActive: true }).toObject(), category: { _id, name, slug } };
  });
  const sections = homeSections(kit, (name) => String(ids.get(name))).map((section) => ({ ...toSection(section), linkedProducts: (section.linkedProducts ?? []).flatMap((id) => products.filter(({ _id }) => String(_id) === id)) }));
  return {
    dress: dressOf(kit),
    hero: heroToTry(heroOf(kit)),
    sections,
    menu: menuLinks(kit),
    questions: questionsToTry(kit),
    shop: { products: products.reverse(), categories, collections: kit.collections.map(({ name, slug, image, description }) => ({ _id: new Types.ObjectId(), name, slug, description, coverImage: image, isActive: true })) }
  };
};

const questionsToTry = ({ faqs }: ShopKit) => faqs.map(([question, answer, category]) => ({ _id: slugify(question), question, answer, category }));
