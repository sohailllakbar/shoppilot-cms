import type { Model } from "mongoose";
import { ArticleModel } from "../models/article.model.js";
import { BannerModel } from "../models/banner.model.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { FAQModel } from "../models/faq.model.js";
import { NavigationItemModel } from "../models/navigation.model.js";
import { PageModel } from "../models/page.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";
import type { ShopFaults } from "../utils/setup-steps.js";
import { collectLinks, findDoubleRow, findForgotten, forgottenSentence, linksInText, templateWords, type ShopLink } from "../utils/shopCheck.js";
import { liveArticles } from "./article.service.js";
import { isKnownAddress } from "./seo.service.js";

const heroEditor = "/website-builder/pages/home/sections/hero";
/** From this many products on, one photo for all of them is no accident of two sizes. */
const tooManyForOnePhoto = 3;

type Shown = { hero: unknown; bar: unknown[] };
type Place = { place: string; href: string };

/** Products, pages and questions are searched in the database: a shop can have thousands. */
const forgottenIn = async (model: unknown, shown: object, fields: string[], placeOf: (found: { _id: unknown; name: string }) => Place) => {
  const found = (await (model as Model<Record<string, unknown>>).findOne({ ...shown, $or: fields.map((field) => ({ [field]: templateWords })) }).select(fields.join(" ")).lean()) as (Record<string, string> & { _id: unknown }) | null;
  if (!found) return null;
  return { text: fields.map((field) => forgottenSentence(found[field])).find(Boolean) ?? "", ...placeOf({ _id: found._id, name: found[fields[0]!] ?? "" }) };
};

/** What an owner does not notice any more, because they see their shop every day. */
export const checkShop = async ({ hero, bar }: Shown): Promise<ShopFaults> => {
  const [sections, menu, pages, articles, withoutPhoto, [shared]] = await Promise.all([
    PageSectionModel.find({ isActive: true, pageKey: "home", type: { $ne: "hero" } })
      .populate({ path: "linkedBanner", model: BannerModel, match: { isActive: true }, select: "title subtitle description buttonText buttonLink secondaryButtonText secondaryButtonLink" })
      .sort({ sortOrder: 1 })
      .lean(),
    NavigationItemModel.find({ isActive: true, linkType: { $ne: "dropdown" } }).select("label linkType linkValue").lean(),
    PageModel.find({ status: "published" }).select("title content").lean(),
    ArticleModel.find(liveArticles()).select("title content").lean(),
    ProductModel.find({ isActive: true, "images.0": { $exists: false } }).select("name").sort({ createdAt: -1 }).lean(),
    ProductModel.aggregate<{ names: string[]; first: unknown }>([
      { $match: { isActive: true, "images.0": { $exists: true } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: { $arrayElemAt: ["$images", 0] }, names: { $push: "$name" }, first: { $first: "$_id" }, count: { $sum: 1 } } },
      { $match: { count: { $gte: tooManyForOnePhoto } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 1 }
    ])
  ]);

  // As the shop receives it: no dates and ids from the database in between.
  const shown = JSON.parse(JSON.stringify({ hero: hero ?? null, bar, sections })) as Shown & { sections: Parameters<typeof findDoubleRow>[0] };
  const shownParts: Array<Place & { content: unknown }> = [
    { place: "Your large picture", href: heroEditor, content: shown.hero },
    { place: "Your announcement bar", href: "/announcement-bar", content: shown.bar },
    { place: "Your home page", href: "/website-builder", content: shown.sections }
  ];
  const forgotten = shownParts.map(({ content, ...where }) => ({ text: findForgotten(content), ...where })).find(({ text }) => text) ?? (
    await Promise.all([
      forgottenIn(PageModel, { status: "published" }, ["title", "excerpt", "content"], ({ _id, name }) => ({ place: `Your page “${name}”`, href: `/pages/${String(_id)}` })),
      forgottenIn(ArticleModel, liveArticles(), ["title", "excerpt", "content"], ({ _id, name }) => ({ place: `Your article “${name}”`, href: `/journal/${String(_id)}` })),
      forgottenIn(FAQModel, { isActive: true }, ["question", "answer"], () => ({ place: "One of your questions (FAQs)", href: "/faqs" })),
      forgottenIn(ProductModel, { isActive: true }, ["name", "shortDescription", "description"], ({ _id, name }) => ({ place: `Your product “${name}”`, href: `/products/${String(_id)}` })),
      forgottenIn(CategoryModel, { isActive: true }, ["name", "description"], () => ({ place: "One of your categories", href: "/categories" })),
      forgottenIn(CollectionModel, { isActive: true }, ["name", "description"], () => ({ place: "One of your collections", href: "/collections" }))
    ])
  ).find(Boolean);

  const links: Array<ShopLink & Place> = [
    ...menu.flatMap(({ label, linkType, linkValue }) => collectLinks({ label, link: { type: linkType, value: linkValue } }).map((link) => ({ ...link, place: "your menu", href: "/navigation" }))),
    ...shownParts.flatMap(({ place, href, content }) => collectLinks(content).map((link) => ({ ...link, place: place.replace("Your", "your"), href }))),
    ...pages.flatMap(({ _id, title, content }) => linksInText(content).map((link) => ({ ...link, place: `your page “${title}”`, href: `/pages/${String(_id)}` }))),
    ...articles.flatMap(({ _id, title, content }) => linksInText(content).map((link) => ({ ...link, place: `your article “${title}”`, href: `/journal/${String(_id)}` })))
  ];
  const paths = [...new Set(links.map(({ path }) => path))];
  const dead = new Set((await Promise.all(paths.map(async (path) => ({ path, isThere: await isKnownAddress(path) })))).filter(({ isThere }) => !isThere).map(({ path }) => path));

  return {
    doubleRow: findDoubleRow(shown.sections),
    forgotten: forgotten ?? null,
    deadLinks: links.filter(({ path }) => dead.has(path)),
    withoutPhoto: { names: withoutPhoto.map(({ name }) => name), href: withoutPhoto[0] ? `/products/${String(withoutPhoto[0]._id)}` : "/products" },
    samePhoto: { names: shared?.names ?? [], href: shared ? `/products/${String(shared.first)}` : "/products" }
  };
};
