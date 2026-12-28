import { Types, type QueryFilter } from "mongoose";
import { InventoryModel } from "../models/inventory.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { logger } from "../utils/logger.js";
import type { ListCostsQuery, SaveCostsInput, SaveParcelCostsInput } from "../validations/earnings.validation.js";
import { getStoreSettings } from "./settings.service.js";
import { stockRecordOf } from "./stockShelf.service.js";

// What the shop pays: for one piece, and for one parcel. Only for the owner, never for shoppers.
// The price of a piece stands in the stock record, next to the supplier, so there is one place for it.

export type CostOf = (product: string, variantId: string) => number | null;

const keyOf = (product: string, variantId: string) => `${product}/${variantId}`;

/** What one piece costs today: the size's own cost, or the one of the product, or null when nobody wrote it down. */
export const readCosts = async (filter: { product?: { $in: Types.ObjectId[] } } = {}): Promise<{ costOf: CostOf; own: Map<string, number> }> => {
  const records = await InventoryModel.find({ ...filter, costPrice: { $gt: 0 } }).select("product variantId costPrice").lean();
  const own = new Map(records.map(({ product, variantId, costPrice }) => [keyOf(String(product), variantId ?? ""), costPrice ?? 0]));
  return { own, costOf: (product, variantId) => own.get(keyOf(product, variantId)) ?? own.get(keyOf(product, "")) ?? null };
};

export const readParcelCosts = async () => {
  const settings = await SettingsModel.findOne().select("parcelCosts").lean();
  return { parcel: settings?.parcelCosts?.parcel ?? null, back: settings?.parcelCosts?.back ?? null };
};

type BoughtOrder = { _id: Types.ObjectId; items: Array<{ product: Types.ObjectId; variantId?: string | null }> };

/** Writes today's costs down with a new order, so that last month stays as it was when a supplier gets more expensive. */
const rememberCosts = async ({ _id, items }: BoughtOrder) => {
  const [{ costOf }, { parcel, back }] = await Promise.all([readCosts({ product: { $in: items.map(({ product }) => product) } }), readParcelCosts()]);
  const lines = items.flatMap(({ product, variantId }) => {
    const cost = costOf(String(product), variantId ?? "");
    return cost === null ? [] : [{ product, variantId: variantId ?? "", cost }];
  });
  if (!lines.length && parcel === null && back === null) return;
  await OrderModel.updateOne({ _id }, { $set: { costs: { lines, ...(parcel === null ? {} : { parcel }), ...(back === null ? {} : { back }) } } }, { timestamps: false });
};

/** After the order is safe, and nobody waits for it. When it goes wrong, the costs of the day of the report are used. */
export const rememberCostsLater = (order: BoughtOrder) => void rememberCosts(order).catch((error: unknown) => logger.error("Failed to write down the costs of an order", { error: error instanceof Error ? error.message : String(error), orderId: String(order._id) }));

type CostProduct = Pick<Product, "name" | "images" | "price" | "discountPrice" | "isActive" | "variants"> & { _id: Types.ObjectId };
const productFields = "name images price discountPrice isActive variants.id variants.title variants.enabled variants.price variants.discountPrice";
const soldSizes = (product: CostProduct) => (product.variants ?? []).filter(({ enabled }) => enabled !== false);
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Products whose cost is known for every size that is for sale. */
const completeProducts = async (own: Map<string, number>) => {
  const [whole, inParts] = [new Set<string>(), new Set<string>()];
  for (const key of own.keys()) {
    const [product, variantId] = [key.slice(0, 24), key.slice(25)];
    (variantId ? inParts : whole).add(product);
  }
  const toLookAt = [...inParts].filter((product) => !whole.has(product));
  const products = toLookAt.length ? await ProductModel.find({ _id: { $in: toLookAt } }).select("variants.id variants.enabled").lean<CostProduct[]>() : [];
  for (const product of products) {
    const sizes = soldSizes(product);
    if (sizes.length && sizes.every(({ id }) => own.has(keyOf(String(product._id), id)))) whole.add(String(product._id));
  }
  return [...whole].map((id) => new Types.ObjectId(id));
};

/** Every product with what it costs and what it sells for. */
export const listCosts = async ({ page, limit, search, show, product }: ListCostsQuery) => {
  const { own } = await readCosts();
  const complete = await completeProducts(own);
  const pattern = search ? new RegExp(escapeRegex(search), "i") : null;
  const filter: QueryFilter<Product> = {
    ...(product ? { _id: product } : show === "missing" ? { _id: { $nin: complete } } : {}),
    ...(pattern ? { $or: [{ name: pattern }, { sku: pattern }, { "variants.sku": pattern }] } : {})
  };
  const [products, total, all, missing] = await Promise.all([
    ProductModel.find(filter).select(productFields).sort({ name: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean<CostProduct[]>(),
    ProductModel.countDocuments(filter),
    ProductModel.countDocuments(),
    ProductModel.countDocuments({ _id: { $nin: complete } })
  ]);
  return {
    products: products.map((item) => {
      const id = String(item._id);
      const price = item.discountPrice ?? item.price;
      return {
        _id: id,
        name: item.name,
        image: item.images?.[0] ?? "",
        isActive: item.isActive,
        price,
        cost: own.get(keyOf(id, "")) ?? null,
        sizes: soldSizes(item).map((size) => ({ variantId: size.id, title: size.title, price: size.price === null || size.price === undefined ? price : size.discountPrice ?? size.price, cost: own.get(keyOf(id, size.id)) ?? null }))
      };
    }),
    counts: { all, missing },
    pagination: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) }
  };
};

/** The orders that remember another cost for these pieces get the new one, because the old one was wrong. */
const correctOldOrders = async (product: string, variantId: string, cost: number, own: Map<string, number>) => {
  const id = new Types.ObjectId(product);
  // The cost of a product says nothing about a size that has its own.
  const ownSizes = [...own.keys()].filter((key) => key.startsWith(`${product}/`) && key.length > 25).map((key) => key.slice(25));
  await OrderModel.updateMany(
    { "costs.lines.product": id },
    { $set: { "costs.lines.$[line].cost": cost } },
    { arrayFilters: [{ "line.product": id, "line.variantId": variantId || { $nin: ownSizes } }], timestamps: false }
  );
};

const atOnce = 10;

/** Saves what pieces cost. Answers which numbers were different before, so the owner can say that the old one was a mistake. */
export const saveCosts = async ({ costs, forOldOrders }: SaveCostsInput, userId: string) => {
  const before = (await readCosts({ product: { $in: costs.map(({ product }) => new Types.ObjectId(product)) } })).own;
  for (let start = 0; start < costs.length; start += atOnce) {
    await Promise.all(costs.slice(start, start + atOnce).map(async ({ product, variantId, cost }) => {
      if ((before.get(keyOf(product, variantId)) ?? null) === (cost || null)) return;
      const record = cost ? await stockRecordOf(product, variantId, userId) : undefined;
      await InventoryModel.updateOne(record ? { _id: record } : { product, variantId }, { $set: { costPrice: cost ?? 0, updatedBy: userId } });
    }));
  }
  const now = (await readCosts({ product: { $in: costs.map(({ product }) => new Types.ObjectId(product)) } })).own;
  if (forOldOrders) for (const { product, variantId, cost } of costs) if (cost) await correctOldOrders(product, variantId, cost, now);
  return {
    saved: costs.length,
    changed: costs.flatMap(({ product, variantId, cost }) => {
      const old = before.get(keyOf(product, variantId));
      return old && cost && old !== cost ? [{ product, variantId, from: old, to: cost }] : [];
    })
  };
};

export const saveParcelCosts = async ({ parcel, back, forOldOrders }: SaveParcelCostsInput) => {
  // A shop that never opened its settings has none yet, and there would be nothing to write on.
  await getStoreSettings();
  const before = await readParcelCosts();
  await SettingsModel.updateOne({}, { $set: { parcelCosts: { parcel, back } } });
  // An order without its own number follows the one of today.
  if (forOldOrders) await OrderModel.updateMany({ costs: { $exists: true } }, { $unset: { "costs.parcel": "", "costs.back": "" } }, { timestamps: false });
  return { parcel, back, hadOther: (before.parcel !== null && before.parcel !== parcel) || (before.back !== null && before.back !== back) };
};
