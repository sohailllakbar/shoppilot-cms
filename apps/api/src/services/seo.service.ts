import { getTenantContext } from "../context/tenant-context.js";
import { ArticleModel } from "../models/article.model.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { PageModel } from "../models/page.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { oldShopPath } from "../utils/old-shop-path.js";
import { currentPrice } from "../utils/salePrices.js";
import { liveArticles } from "./article.service.js";
import { getFinder } from "./finder.service.js";
import { getLiveSets } from "./offer.service.js";
import { inShopperLanguage } from "./ownWords.service.js";

export type SeoPage = {
  /** False when the shop has no such page, so the web server can answer 404. */
  found: boolean;
  /** For a short address such as /sale: the page it leads to. Empty for every other address. */
  movedTo: string;
  /** The old address can never mean anything else, so search engines may forget it. */
  movedForGood: boolean;
  storeName: string;
  language: string;
  title: string;
  /** The title without the name of the shop, for a store that puts its own words into another language. Empty on the home page. */
  titleStart: string;
  description: string;
  image: string;
  /** Pages that are private or worthless in search results. */
  noindex: boolean;
  product: null | {
    /** The API's memory finds the answers with a product by its id, when somebody orders it. */
    id: string;
    name: string;
    sku: string;
    images: string[];
    price: number;
    currency: string;
    inStock: boolean;
    rating: null | { average: number; count: number };
    /** Every size and colour, for a link that leads to one of them. */
    variants: Array<{ id: string; price: number; inStock: boolean }>;
  };
  article: null | { name: string; photo: string; author: string; publishedAt: string; updatedAt: string };
};

// Same titles as the storefront pages themselves.
const publicPages: Record<string, string> = { "/products": "All products", "/categories": "Categories", "/delivery": "Delivery", "/contact": "Contact us", "/faqs": "FAQs", "/reviews": "Customer reviews" };
const privatePages: Record<string, string> = {
  "/search": "Search",
  "/cart": "Cart",
  "/checkout": "Checkout",
  "/account": "Your account",
  "/wishlist": "Wishlist",
  "/track-order": "Track your order",
  "/gift-card": "Your gift card",
  "/forgot-password": "Forgot password",
  "/reset-password": "Choose a new password",
  "/order-success": "Order confirmed",
  "/collections": "All products",
  "/health": "Store status"
};

/** Search results and link previews show plain text only, and not much of it. */
export const plainText = (value: string | null | undefined, limit = 200) => {
  const text = (value ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : `${text.slice(0, limit).replace(/\s+\S*$/, "")}…`;
};

type Content = Partial<Pick<SeoPage, "title" | "description" | "image" | "noindex" | "article">> & { product?: Omit<NonNullable<SeoPage["product"]>, "currency">; /** What to say of it when the owner wrote nothing. The storefront's web server knows these sentences in every language. */ usual?: (title: string) => string };

const readProduct = async (slug: string): Promise<Content | null> => {
  const product = await ProductModel.findOne({ ...(/^[a-f\d]{24}$/i.test(slug) ? { $or: [{ slug }, { _id: slug }] } : { slug }), isActive: true }).select("name sku images price discountPrice stock shortDescription description variants").lean();
  if (!product) return null;
  const [rating] = await ReviewModel.aggregate<{ average: number; count: number }>([
    { $match: { product: product._id, status: "approved" } },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);

  return {
    title: product.name,
    description: product.shortDescription || product.description,
    image: product.images[0] ?? "",
    product: {
      id: String(product._id),
      name: product.name,
      sku: product.sku ?? "",
      images: product.images.slice(0, 5),
      price: product.discountPrice ?? product.price,
      inStock: product.stock > 0,
      rating: rating ? { average: Math.round(rating.average * 10) / 10, count: rating.count } : null,
      variants: product.variants.filter((variant) => variant.enabled !== false).map((variant) => ({ id: variant.id, price: currentPrice(product, variant), inStock: variant.stock > 0 }))
    }
  };
};

const readContent = async (path: string): Promise<Content | null> => {
  if (path === "/") return {};
  if (publicPages[path]) return { title: publicPages[path] };
  // Without a set there is nothing on it, so search engines should not keep it.
  if (path === "/finder") {
    const finder = await getFinder();
    return finder ? { title: finder.title, description: finder.text } : { title: "Find the right one", noindex: true };
  }
  if (path === "/sets") return { title: "Sets", noindex: !(await getLiveSets()).length };
  if (path === "/journal") return { title: "Journal", noindex: !(await ArticleModel.exists(liveArticles())) };
  if (privatePages[path]) return { title: privatePages[path], noindex: true };

  const [, section, slug, ...rest] = path.split("/");
  if (!slug || rest.length) return null;
  // From a message to a buyer, who should see a preview in WhatsApp. The code itself is only checked by the page.
  if (section === "rate") return { title: "How is it?", noindex: true };
  if (section === "products") return readProduct(slug);
  if (section === "categories") {
    const category = await CategoryModel.findOne({ slug, isActive: true }).select("name description image").lean();
    return category && { title: category.name, description: category.description ?? "", usual: (title) => `Browse products in ${title}`, image: category.image ?? "" };
  }
  if (section === "collections") {
    const collection = await CollectionModel.findOne({ slug, isActive: true }).select("name description image").lean();
    return collection && { title: collection.name, description: collection.description ?? "", usual: (title) => `Browse ${title}`, image: collection.image ?? "" };
  }
  if (section === "pages") {
    const page = await PageModel.findOne({ slug, status: "published" }).select("title excerpt metaTitle metaDescription featuredImage ogImage").lean();
    return page && { title: page.metaTitle || page.title, description: page.metaDescription || page.excerpt || "", usual: (title) => `Read ${title}.`, image: page.ogImage || page.featuredImage || "" };
  }
  if (section === "journal") {
    const article = await ArticleModel.findOne({ ...liveArticles(), slug }).select("title excerpt metaTitle metaDescription photo ogImage author publishedAt updatedAt").lean();
    return article && {
      title: article.metaTitle || article.title,
      description: article.metaDescription || article.excerpt,
      usual: (title) => `Read ${title}.`,
      image: article.ogImage || article.photo,
      article: { name: article.title, photo: article.photo, author: article.author, publishedAt: article.publishedAt!.toISOString(), updatedAt: article.updatedAt.toISOString() }
    };
  }
  return null;
};

// What owners write in banners and menus, for a store that has no collection or page of that name.
const usualWords = new Map([
  ...["sale", "on-sale", "clearance", "offers", "discounts"].map((word) => [word, "/products?sale=true"] as const),
  ...["new-arrivals", "new-in", "new", "latest"].map((word) => [word, "/products?sort=newest"] as const),
  ...["shipping", "shipping-policy", "delivery-information"].map((word) => [word, "/delivery"] as const),
  ...["blog", "blogs", "articles", "news"].map((word) => [word, "/journal"] as const)
]);

/** Where an address such as "/sale" leads: the collection, category or page of that name, or else what the word means. */
const readShortAddress = async (path: string): Promise<string> => {
  const slug = path.slice(1).toLowerCase();
  if (!slug || slug.includes("/")) return "";
  const [collection, category, page] = await Promise.all([
    CollectionModel.exists({ slug, isActive: true }),
    CategoryModel.exists({ slug, isActive: true }),
    PageModel.exists({ slug, status: "published" })
  ]);
  const section = collection ? "collections" : category ? "categories" : page ? "pages" : "";
  return section ? `/${section}/${encodeURIComponent(slug)}` : usualWords.get(slug) ?? "";
};

/** A link in the form of the owner's old platform: the page of ours that has the same name. */
const readOldAddress = async (path: string) => {
  const { paths, isForGood } = oldShopPath(path);
  for (const each of paths) if (await readContent(each)) return { movedTo: each, isForGood };
  return null;
};

/** Whether a shopper finds something behind an address of the shop, such as "/collections/eid" or "/sale". */
export const isKnownAddress = async (path: string) => (await readContent(path)) !== null || (await readShortAddress(path)) !== "";

/** What search engines and link previews should know about one storefront address. */
export const getSeoPage = async (requestedPath: string): Promise<SeoPage> => {
  const path = requestedPath.replace(/\/+$/, "") || "/";
  const storeId = getTenantContext()?.storeId;
  const [settings, content, demo] = await Promise.all([
    SettingsModel.findOne({}).select("storeName metaTitle metaDescription ogImage logo language currency maintenanceMode isStoreActive").lean(),
    readContent(path),
    storeId ? StoreModel.exists({ _id: storeId, isDemo: true }) : null
  ]);
  const storeName = settings?.storeName?.trim() || "Store";
  // A new shop takes no orders while it is full of samples, and Google should not learn those.
  const [shortAddress, oldAddress, hasSamples] = await Promise.all([content ? "" : readShortAddress(path), content ? null : readOldAddress(path), settings?.isStoreActive === false ? ProductModel.exists({ isSample: true }) : null]);

  const movedTo = shortAddress || oldAddress?.movedTo || "";
  const inLanguage = await inShopperLanguage([content?.title, content?.description, content?.product?.name, content?.article?.name, settings?.metaTitle, settings?.metaDescription]);
  const titleStart = content?.title ? inLanguage(content.title) : "";

  return {
    found: content !== null || movedTo !== "",
    movedTo,
    movedForGood: !shortAddress && Boolean(oldAddress?.isForGood),
    storeName,
    language: settings?.language || "en",
    titleStart: content ? titleStart : "Page not found",
    title: titleStart ? `${titleStart} | ${storeName}` : content ? inLanguage(settings?.metaTitle ?? "").trim() || storeName : `Page not found | ${storeName}`,
    description: plainText(inLanguage(content?.description ?? "") || content?.usual?.(titleStart) || inLanguage(settings?.metaDescription ?? "")),
    image: content?.image || settings?.ogImage || settings?.logo || "",
    // A closed shop shows only a message, which should not replace its pages in search results. A demo shop sells nothing.
    noindex: Boolean(demo) || Boolean(hasSamples) || content === null || content.noindex === true || settings?.maintenanceMode === true,
    product: content?.product ? { ...content.product, name: inLanguage(content.product.name), currency: settings?.currency || "PKR" } : null,
    article: content?.article ? { ...content.article, name: inLanguage(content.article.name) } : null
  };
};

const sitemapLimit = 45000;
const feedLimit = 20000;

/**
 * Every product in the shop, for the lists that Google and Meta read for ads. Only what the shop itself
 * shows. The storefront's web server writes the list, with the same rules for prices and sizes as the shop.
 */
export const getProductFeed = async () => {
  const [settings, products] = await Promise.all([
    SettingsModel.findOne({}).select("storeName storeType currency maintenanceMode isStoreActive").lean(),
    ProductModel.find({ isActive: true, isSample: { $ne: true } })
      .select("name slug shortDescription description category images price discountPrice saleEndsAt sku stock sizes colors options variants attributes.key attributes.label attributes.type attributes.value attributes.showOnStorefront")
      .sort({ _id: -1 })
      .limit(feedLimit)
      .populate<{ category: { name: string } | null }>("category", "name")
      .lean()
  ]);

  return {
    storeName: settings?.storeName?.trim() || "Store",
    storeType: settings?.storeType ?? "clothes",
    currency: settings?.currency || "PKR",
    isOpen: settings?.maintenanceMode !== true && settings?.isStoreActive !== false,
    products: products.map(({ shortDescription, description, category, ...product }) => ({ ...product, category: category?.name ?? "", description: plainText(description || shortDescription, 5000) }))
  };
};

/** Every address that customers can open and search engines should know. */
export const getSitemapEntries = async () => {
  const read = (section: string, items: Array<{ slug: string; updatedAt?: Date | null }>) => items.map(({ slug, updatedAt }) => ({ path: `/${section}/${encodeURIComponent(slug)}`, updatedAt: updatedAt ?? null }));
  const [categories, collections, pages, articles, products, sets, finder] = await Promise.all([
    CategoryModel.find({ isActive: true }).select("slug updatedAt").lean(),
    CollectionModel.find({ isActive: true }).select("slug updatedAt").lean(),
    PageModel.find({ status: "published" }).select("slug updatedAt").lean(),
    ArticleModel.find(liveArticles()).select("slug updatedAt").sort({ publishedAt: -1 }).lean(),
    ProductModel.find({ isActive: true }).select("slug updatedAt").sort({ updatedAt: -1 }).limit(sitemapLimit).lean(),
    getLiveSets(),
    getFinder()
  ]);

  return [
    ...["/", ...Object.keys(publicPages), ...(sets.length ? ["/sets"] : []), ...(finder ? ["/finder"] : []), ...(articles.length ? ["/journal"] : [])].map((path) => ({ path, updatedAt: null })),
    ...read("categories", categories),
    ...read("collections", collections),
    ...read("pages", pages),
    ...read("journal", articles),
    ...read("products", products)
  ].slice(0, 50000);
};
