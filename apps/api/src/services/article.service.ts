import type { QueryFilter, Types } from "mongoose";
import { ArticleModel, type Article } from "../models/article.model.js";
import { ApiError } from "../utils/api-error.js";
import { minutesToRead } from "../utils/minutes-to-read.js";
import type { CreateArticleInput, ListArticlesQuery, UpdateArticleInput } from "../validations/article.validation.js";
import { chosenProducts } from "./productCards.service.js";
import { withStoreDays } from "./storeDays.service.js";

/** What a card in a list shows. The text itself only comes with the article. */
const cardFields = "title slug excerpt photo topic author publishedAt minutes";
const mostBeside = 3;
const newestFirst = { publishedAt: -1, _id: -1 } as const;

/** What shoppers see: published, and its day has come. */
export const liveArticles = (now = new Date()): QueryFilter<Article> => ({ status: "published", publishedAt: { $lte: now } });

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listArticles = async ({ page, limit, live, status, topic, product, search }: ListArticlesQuery) => {
  const shown: QueryFilter<Article> = live ? liveArticles() : status ? { status } : {};
  const pattern = search ? new RegExp(escapeRegex(search), "i") : null;
  const filter: QueryFilter<Article> = {
    ...shown,
    ...(topic ? { topic } : {}),
    ...(product ? { products: product } : {}),
    ...(pattern ? { $or: [{ title: pattern }, { excerpt: pattern }, { topic: pattern }] } : {})
  };

  const [articles, total, topics] = await Promise.all([
    ArticleModel.find(filter)
      .select(live ? cardFields : `${cardFields} status updatedAt`)
      // A draft without a day is what the owner works on now, so it stands first in the admin.
      .sort(live ? newestFirst : { status: 1, ...newestFirst })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ArticleModel.countDocuments(filter),
    ArticleModel.distinct("topic", shown)
  ]);

  return {
    articles,
    topics: topics.filter(Boolean).sort((one, other) => one.localeCompare(other)),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
};

/** The newest articles that talk about a product, for its page. */
export const articlesAbout = (productId: Types.ObjectId) =>
  ArticleModel.find({ ...liveArticles(), products: productId }).select(cardFields).sort(newestFirst).limit(mostBeside).lean();

/** The ones about the same topic first, then the newest. */
const readBeside = async ({ _id, topic }: Pick<Article, "_id" | "topic">) => {
  const read = (filter: QueryFilter<Article>, limit: number) => ArticleModel.find({ ...liveArticles(), ...filter }).select(cardFields).sort(newestFirst).limit(limit).lean();
  const same = topic ? await read({ _id: { $ne: _id }, topic }, mostBeside) : [];
  return same.length === mostBeside ? same : [...same, ...(await read({ _id: { $nin: [_id, ...same.map((article) => article._id)] } }, mostBeside - same.length))];
};

export const getLiveArticle = async (slug: string) => {
  const article = await ArticleModel.findOne({ ...liveArticles(), slug }).select(`${cardFields} content products metaTitle metaDescription ogImage updatedAt`).lean();
  if (!article) throw new ApiError(404, "Article not found");
  const [products, more] = await Promise.all([chosenProducts(article.products), readBeside(article)]);
  return { article: { ...article, products }, more };
};

/** For the admin, also when it is hidden. */
export const getArticle = async (id: string) => {
  const article = await ArticleModel.findById(id).populate({ path: "products", select: "name images isActive" });
  if (!article) throw new ApiError(404, "Article not found");
  return article;
};

const ensureOwnSlug = async (slug: string, id?: string) => {
  if (await ArticleModel.exists({ slug, ...(id ? { _id: { $ne: id } } : {}) })) throw new ApiError(409, "Article slug already exists");
};

/** The chosen day begins at midnight of the shop, not of London. */
const readDay = async (day: Date) => (await withStoreDays({ startDate: day })).startDate;

export const createArticle = async (input: CreateArticleInput, userId: string) => {
  await ensureOwnSlug(input.slug);
  const publishedAt = input.publishedAt ? await readDay(input.publishedAt) : input.status === "published" ? new Date() : null;
  const article = await ArticleModel.create({ ...input, publishedAt, minutes: minutesToRead(input.content), createdBy: userId, updatedBy: userId });
  return getArticle(article.id);
};

export const updateArticle = async (id: string, input: UpdateArticleInput, userId: string) => {
  const article = await ArticleModel.findById(id);
  if (!article) throw new ApiError(404, "Article not found");
  if (input.slug) await ensureOwnSlug(input.slug, id);

  const { publishedAt, ...rest } = input;
  article.set({ ...rest, updatedBy: userId });
  if (input.content) article.minutes = minutesToRead(input.content);
  if (publishedAt !== undefined) article.publishedAt = publishedAt ? await readDay(publishedAt) : null;
  if (article.status === "published" && !article.publishedAt) article.publishedAt = new Date();
  await article.save();
  return getArticle(id);
};

export const deleteArticle = async (id: string) => {
  if (!(await ArticleModel.findByIdAndDelete(id))) throw new ApiError(404, "Article not found");
};
