import { CategoryModel } from "../models/category.model.js";
import { ProductModel } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { movedPriceChanges, type PricedProduct } from "../utils/salePrices.js";
import type { ChangeSeveralInput } from "../validators/product.validation.js";
import { applySales } from "./sale.service.js";

const maxTries = 5;
const atOnce = 20;

/** Makes all prices of one product so many percent higher or lower. */
const movePricesOf = async (id: string, percent: number, userId: string) => {
  for (let tries = 0; tries < maxTries; tries += 1) {
    const product = await ProductModel.findById(id).select("price discountPrice variants.id variants.price variants.discountPrice saleEndsAt sale updatedAt").lean();
    if (!product) return;
    // Only when nobody saved or bought it since it was read: the sizes are named by their place in the list.
    const { matchedCount } = await ProductModel.updateOne({ _id: id, updatedAt: product.updatedAt }, { $set: { ...movedPriceChanges(product as PricedProduct, percent), updatedBy: userId } });
    if (matchedCount) return;
  }
  throw new ApiError(409, "Somebody is changing these products. Please look at the prices before you try again");
};

/** One change for many products at once. Ids that are gone, or that belong to somebody else, are left out. */
export const changeSeveralProducts = async ({ ids, change }: ChangeSeveralInput, userId: string) => {
  if (change.category && !(await CategoryModel.exists({ _id: change.category }))) throw new ApiError(400, "This category does not exist any more");

  const found = (await ProductModel.find({ _id: { $in: ids } }).select("_id").lean()).map(({ _id }) => String(_id));
  if (!found.length) throw new ApiError(404, "These products are not there any more");

  const { pricePercent, ...fields } = change;
  if (pricePercent !== undefined) {
    for (let start = 0; start < found.length; start += atOnce) await Promise.all(found.slice(start, start + atOnce).map((id) => movePricesOf(id, pricePercent, userId)));
  } else await ProductModel.updateMany({ _id: { $in: found } }, { $set: { ...fields, updatedBy: userId } });

  // A sale can be for a category or a collection, so a product may have just come into it.
  await applySales();
  return { changed: found.length };
};

export const deleteSeveralProducts = async (ids: string[]) => ({ deleted: (await ProductModel.deleteMany({ _id: { $in: ids } })).deletedCount });
