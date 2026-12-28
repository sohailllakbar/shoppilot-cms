import type { QueryFilter, SortOrder } from "mongoose";
import { ProductModel, type Product } from "../models/product.model.js";

// What a product card and its size picker need.
const cardFields = "name slug images price discountPrice stock isActive isFeatured saleLabel shortDescription category sizes colors options variants personalText attributes";

/** The live products a part of a page shows. */
export const liveProducts = async (filter: QueryFilter<Product>, limit: number, sort: Record<string, SortOrder> = { isFeatured: -1, createdAt: -1 }) => {
  const products = await ProductModel.find({ ...filter, isActive: true }).select(cardFields).populate("category", "name slug").sort(sort).limit(limit);
  // A card shows one short fact, such as the metal. A list of ingredients would only make the page heavy.
  for (const product of products) product.set("attributes", product.attributes.filter((fact) => fact.type !== "textarea"));
  return products;
};

/** The ones the owner chose by hand, in the owner's order. A hidden product is left out. */
export const chosenProducts = async (chosen: unknown[]) => {
  if (!chosen.length) return [];
  const ids = chosen.map(String);
  const products = await liveProducts({ _id: { $in: ids } }, ids.length);
  return products.sort((first, second) => ids.indexOf(String(first._id)) - ids.indexOf(String(second._id)));
};
