import type { QueryFilter, SortOrder } from "mongoose";
import { ProductModel, type Product } from "../models/product.model.js";

type PageOfProducts = { filter: QueryFilter<Product>; sort: string; otherwise: Record<string, SortOrder>; skip: number; limit: number; fields?: string; /** These products in this order. */ picked?: unknown[] };

/**
 * One page of products in the order that was asked for: by price, or as the owner chose them. "Price"
 * is what shoppers pay: the sale price, or the normal one when there is none. A list cannot be sorted
 * by these, so the database first says which products belong on this page. The id comes last
 * everywhere: products made at the same moment would else be on two pages, or on none.
 */
export const findProductsInOrder = async ({ filter, sort, otherwise, skip, limit, fields = "", picked }: PageOfProducts) => {
  const direction = /^price[-_]asc$/.test(sort) ? 1 : /^price[-_]desc$/.test(sort) ? -1 : 0;
  const read = (wanted: QueryFilter<Product>) => ProductModel.find(wanted).select(fields).populate("category", "name slug");
  if (!direction && !picked) return read(filter).sort({ ...otherwise, _id: -1 }).skip(skip).limit(limit);

  const page = await ProductModel.aggregate<{ _id: unknown }>([
    { $match: ProductModel.find(filter).cast(ProductModel) },
    { $project: { createdAt: 1, place: direction ? { $ifNull: ["$discountPrice", "$price"] } : { $indexOfArray: [picked, "$_id"] } } },
    { $sort: { place: direction || 1, createdAt: -1, _id: -1 } },
    { $skip: skip },
    { $limit: limit },
    { $project: { _id: 1 } }
  ]);
  const ids = page.map(({ _id }) => String(_id));
  const products = new Map((ids.length ? await read({ _id: { $in: ids } }) : []).map((product) => [product.id as string, product]));
  return ids.flatMap((id) => products.get(id) ?? []);
};
