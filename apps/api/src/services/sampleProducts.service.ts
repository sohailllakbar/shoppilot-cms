import { CollectionModel } from "../models/collection.model.js";
import { InventoryModel } from "../models/inventory.model.js";
import { OfferModel } from "../models/offer.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { StockRequestModel } from "../models/stockRequest.model.js";

/** Products that came with a new shop. As soon as the owner saves one, it is no sample any more. */
export const onlySamples = { isSample: true } as const;
export const countSampleProducts = () => ProductModel.countDocuments(onlySamples);

type Point = { product?: unknown };

/** Takes the samples away, and every place that showed them. The owner's own products are never touched. */
export const removeSampleProducts = async () => {
  const ids = (await ProductModel.find(onlySamples).select("_id").lean()).map(({ _id }) => _id);
  if (!ids.length) return { removed: 0 };

  // The mark is asked again here: a sample that the owner saved a moment ago is theirs.
  const { deletedCount } = await ProductModel.deleteMany({ _id: { $in: ids }, ...onlySamples });
  const kept = new Set((await ProductModel.find({ _id: { $in: ids } }).select("_id").lean()).map(({ _id }) => String(_id)));
  const gone = ids.filter((id) => !kept.has(String(id)));
  const isGone = (id: unknown) => gone.some((other) => String(other) === String(id));

  const showing = await PageSectionModel.find({ linkedProducts: { $in: gone } });
  await Promise.all([
    CollectionModel.updateMany({ linkedProducts: { $in: gone } }, { $pull: { linkedProducts: { $in: gone } } }),
    ProductModel.updateMany({ goesWith: { $in: gone } }, { $pull: { goesWith: { $in: gone } } }),
    OfferModel.deleteMany({ products: { $in: gone } }),
    InventoryModel.deleteMany({ product: { $in: gone } }),
    ReviewModel.deleteMany({ product: { $in: gone } }),
    StockRequestModel.deleteMany({ product: { $in: gone } }),
    ...showing.map((section) => {
      const linkedProducts = section.linkedProducts.filter((id) => !isGone(id));
      const settings = (section.settings ?? {}) as { points?: Point[] };
      const points = settings.points?.filter(({ product }) => !isGone(product));
      // A photo with no product left on it rests until the owner puts one there.
      return PageSectionModel.updateOne({ _id: section._id }, { linkedProducts, ...(points ? { settings: { ...settings, points } } : {}), ...(linkedProducts.length ? {} : { isActive: false }) });
    })
  ]);

  return { removed: deletedCount };
};
