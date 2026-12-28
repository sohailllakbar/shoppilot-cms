import type { PipelineStage, Types } from "mongoose";
import { InventoryModel } from "../models/inventory.model.js";
import { InventoryHistoryModel } from "../models/inventoryHistory.model.js";
import { ProductModel } from "../models/product.model.js";
import { StockRequestModel } from "../models/stockRequest.model.js";
import { ApiError } from "../utils/api-error.js";
import type { ListStockShelfQuery, SetStockInput } from "../validations/inventory.validation.js";
import { adjustStock, freshStockNumbers, sellableStock } from "./inventory.service.js";

/** From this number down, a size is called "running low". The dashboard counts the same way. */
export const lowStockFrom = 5;

type StockLine = { variantId: string; label: string; stock: number };
export type ShelfProduct = { _id: Types.ObjectId; name: string; sku: string; image: string; isActive: boolean; total: number; lines: StockLine[] };
type Shelf = { counts: Array<{ all: number; low: number; out: number }>; products: ShelfProduct[] };

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every size and colour that is for sale is one line. A product without choices is one line too. */
const linesStage: PipelineStage.AddFields = {
  $addFields: {
    lines: {
      $let: {
        vars: { sold: { $filter: { input: { $ifNull: ["$variants", []] }, as: "variant", cond: { $ne: ["$$variant.enabled", false] } } } },
        in: {
          $cond: [
            { $gt: [{ $size: "$$sold" }, 0] },
            { $map: { input: "$$sold", as: "variant", in: { variantId: "$$variant.id", label: "$$variant.title", stock: { $max: [{ $ifNull: ["$$variant.stock", 0] }, 0] } } } },
            [{ variantId: "", label: "", stock: { $max: [{ $ifNull: ["$stock", 0] }, 0] } }]
          ]
        }
      }
    }
  }
};

const someLine = (condition: object) => ({ $and: ["$isActive", { $anyElementTrue: { $map: { input: "$lines", as: "line", in: condition } } }] });
const countIf = (field: string) => ({ $sum: { $cond: [field, 1, 0] } });

/** Everything the shop has, as it stands on the shelf. Nobody has to make a record first. */
export const listStockShelf = async ({ search, show, page, limit }: ListStockShelfQuery) => {
  const pattern = search ? new RegExp(escapeRegex(search), "i") : null;
  const [shelf] = await ProductModel.aggregate<Shelf>([
    ...(pattern ? [{ $match: { $or: [{ name: pattern }, { sku: pattern }, { "variants.sku": pattern }, { "variants.title": pattern }] } }] : []),
    linesStage,
    {
      $addFields: {
        total: { $sum: "$lines.stock" },
        // A hidden product cannot run out for anybody.
        isOut: someLine({ $lte: ["$$line.stock", 0] }),
        isLow: someLine({ $and: [{ $gt: ["$$line.stock", 0] }, { $lte: ["$$line.stock", lowStockFrom] }] }),
        sortName: { $toLower: "$name" }
      }
    },
    {
      $facet: {
        counts: [{ $group: { _id: null, all: { $sum: 1 }, low: countIf("$isLow"), out: countIf("$isOut") } }],
        products: [
          ...(show === "all" ? [] : [{ $match: show === "out" ? { isOut: true } : { isLow: true } }]),
          // What sells nothing at all comes before what misses one size.
          { $sort: show === "all" ? { sortName: 1 as const, _id: 1 as const } : { total: 1 as const, sortName: 1 as const, _id: 1 as const } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          { $project: { name: 1, sku: 1, isActive: 1, total: 1, lines: 1, image: { $ifNull: [{ $first: "$images" }, ""] } } }
        ]
      }
    }
  ]);
  const { all, low, out } = shelf?.counts[0] ?? { all: 0, low: 0, out: 0 };
  const total = { all, low, out }[show];
  return { show, search, products: shelf?.products ?? [], counts: { all, low, out }, lowStockFrom, pagination: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) } };
};

/** The record behind a line, made by itself the first time somebody changes the number. */
export const stockRecordOf = async (productId: string, variantId: string, userId: string) => {
  const existing = await InventoryModel.exists({ product: productId, variantId });
  if (existing) return String(existing._id);

  const product = await ProductModel.findById(productId).select("sku stock variants.id variants.sku variants.stock variants.enabled").lean();
  const stock = sellableStock(product, variantId);
  if (!product || stock === null) throw new ApiError(404, "This product or size is no longer there. Please load the page again.");
  const start = { variantId, quantity: stock, reservedQuantity: 0, lowStockThreshold: lowStockFrom, stockStatus: "in_stock" as const };
  const sku = (variantId ? product.variants.find((variant) => variant.id === variantId)?.sku : "") || product.sku;
  try {
    const made = await InventoryModel.create({ product: productId, sku, ...start, ...freshStockNumbers(start, product), createdBy: userId, updatedBy: userId });
    return String(made._id);
  } catch (error) {
    // Two people changed the same number at the same moment. The other one has made the record.
    const other = (error as { code?: number }).code === 11000 ? await InventoryModel.exists({ product: productId, variantId }) : null;
    if (!other) throw error;
    return String(other._id);
  }
};

/**
 * Somebody saw one number and typed another. Only the difference is added, so an order that came in
 * between is not lost. Answers with the number that is on the shelf now.
 */
export const setStock = async ({ product, variantId, from, to }: SetStockInput, userId: string) => {
  const change = to - from;
  if (change) await adjustStock(await stockRecordOf(product, variantId, userId), { quantityChanged: change, reason: "Changed in the stock list", note: "", source: "admin", referenceType: "manual", referenceId: null }, userId);
  const [now, waiting] = await Promise.all([
    ProductModel.findById(product).select("stock variants.id variants.stock variants.enabled").lean(),
    // Customers who asked for a message when it is back.
    from <= 0 && to > 0 ? StockRequestModel.countDocuments({ product, variantId, status: "waiting" }) : 0
  ]);
  const stock = sellableStock(now, variantId);
  if (stock === null) throw new ApiError(404, "This product or size is no longer there. Please load the page again.");
  return { stock, waiting };
};

/** Who changed a number, and when. Orders are not in it: those have their own page. */
export const listStockChanges = async (productId: string) => {
  const product = await ProductModel.findById(productId).select("variants.id variants.title").lean();
  if (!product) throw new ApiError(404, "This product is no longer there");
  const [record, history] = await Promise.all([
    InventoryModel.exists({ product: productId }),
    InventoryHistoryModel.find({ product: productId, quantityChanged: { $ne: 0 } })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate<{ performedBy: { name: string } | null }>("performedBy", "name")
      .populate<{ inventory: { variantId: string } | null }>("inventory", "variantId")
      .lean()
  ]);
  const labels = new Map(product.variants.map((variant) => [variant.id, variant.title]));
  return {
    /** The page with the supplier, the price paid and the place on the shelf. */
    recordId: record ? String(record._id) : null,
    changes: history.map((entry) => ({
      _id: entry._id,
      at: entry.createdAt,
      who: entry.performedBy?.name ?? "",
      label: labels.get(entry.inventory?.variantId ?? "") ?? "",
      before: entry.quantityBefore,
      after: entry.quantityAfter
    }))
  };
};
