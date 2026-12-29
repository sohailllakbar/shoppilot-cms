import { CategoryModel } from "../models/category.model.js";
import { FinderModel, type Finder } from "../models/finder.model.js";
import { ProductModel } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { readChoices } from "../utils/catalog-filters.js";
import { chooseProducts, chooseRoutine, readChosen, type FinderProduct, type Found, type Question } from "../utils/finder.js";
import { lowestPrice } from "../utils/setPrice.js";
import type { SaveFinderInput } from "../validations/finder.validation.js";

const mostProducts = 8;
const mostRead = 2000;
// What a card needs, and what the choice of a size and colour needs.
const shopFields = "name slug category price discountPrice saleEndsAt images sizes colors options variants stock personalText saleLabel attributes isFeatured";

const readLive = async () => FinderModel.findOne({ isActive: true }).lean<Finder>();

/** For shoppers: the questions, without what is behind each answer. */
export const getFinder = async () => {
  const finder = await readLive();
  return finder?.questions.length ? { title: finder.title, text: finder.text, result: finder.result, questions: finder.questions.map(({ text, isMany, answers }) => ({ text, isMany, answers: answers.map(({ label }) => ({ label })) })) } : null;
};

const factsOf = (attributes: Array<{ key: string; value?: unknown; showOnStorefront?: boolean | null }> = []) =>
  attributes.filter(({ showOnStorefront }) => showOnStorefront !== false).map(({ key, value }) => ({ key, values: (Array.isArray(value) ? value : [value]).filter((item) => item !== null && item !== undefined && item !== "").map((item) => (item === true ? "Yes" : item === false ? "No" : String(item))) }));

const readShop = async (): Promise<FinderProduct[]> => {
  const products = await ProductModel.find({ isActive: true, stock: { $gt: 0 } })
    .select("category price discountPrice isFeatured sizes colors attributes.key attributes.value attributes.showOnStorefront options.name options.showOnStorefront options.choices.label options.choices.enabled variants.enabled variants.stock variants.price variants.discountPrice variants.optionValues")
    .sort({ createdAt: -1 })
    .limit(mostRead)
    .lean();
  return products.map((product) => ({
    id: String(product._id),
    category: String(product.category),
    price: lowestPrice(product),
    isFeatured: product.isFeatured,
    facts: factsOf(product.attributes),
    sizes: readChoices(product, "size").map(({ label }) => label),
    colors: readChoices(product, "color").map(({ label }) => label)
  }));
};

/** What fits these answers, with the products themselves and the reasons. */
export const findProducts = async (answers: string) => {
  const finder = await readLive();
  if (!finder) throw new ApiError(404, "This store has no questions at the moment");
  const questions = finder.questions as unknown as Question[];
  const chosen = readChosen(answers, questions);
  const shop = await readShop();
  const found: Array<Found & { label?: string }> = finder.result === "routine" ? chooseRoutine(shop, questions, chosen, finder.steps.map(({ label, category }) => ({ label, category: String(category) }))) : chooseProducts(shop, questions, chosen).slice(0, mostProducts);
  const products = new Map((await ProductModel.find({ _id: { $in: found.map(({ id }) => id) }, isActive: true }).select(shopFields).populate("category", "name slug").lean()).map((product) => [String(product._id), product]));
  return { result: finder.result, found: found.flatMap(({ id, label = "", reasons }) => (products.has(id) ? [{ label, reasons, product: products.get(id)! }] : [])) };
};

/** For the store team: everything, also when it is hidden. Null until somebody saves one. */
export const getFinderForTeam = async () => FinderModel.findOne({}).lean<Finder>();

export const saveFinder = async (input: SaveFinderInput) => {
  const categories = [...new Set([...input.steps.map(({ category }) => category), ...input.questions.flatMap(({ answers }) => answers.flatMap(({ fits }) => fits.filter(({ by }) => by === "category").map(({ value }) => value)))].map((id) => id.toLowerCase()))];
  if (categories.length && (await CategoryModel.countDocuments({ _id: { $in: categories } })) !== categories.length) throw new ApiError(400, "One of these categories is not there any more. Choose another one");
  return FinderModel.findOneAndUpdate({}, { $set: { ...input, steps: input.result === "routine" ? input.steps : [] } }, { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }).lean<Finder>();
};
