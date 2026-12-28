import { Types, type QueryFilter } from "mongoose";
import { requireStoreId, tenantContextStorage } from "../context/tenant-context.js";
import { forgetPublicAnswers } from "../middleware/public-cache.middleware.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { OfferModel } from "../models/offer.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { SaleModel, type Sale } from "../models/sale.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { biggestDiscount } from "../utils/offers.js";
import { ownPrices, reducedPrice, salePriceChanges, type PricedProduct, type RunningSale } from "../utils/salePrices.js";
import type { CreateSaleInput, SalePreviewInput, UpdateSaleInput } from "../validations/sale.validation.js";
import { buildProductFilterForCollection, ownPriceExpression } from "./collection.service.js";
import { withStoreDays } from "./storeDays.service.js";

const maxTries = 5;
const productsAtOnce = 500;

type Period = Pick<Sale, "isActive" | "startDate" | "endDate">;
type Target = Pick<Sale, "scope" | "target">;

export const saleStatus = (sale: Period, now = Date.now()) => {
  if (sale.endDate && sale.endDate.getTime() < now) return "ended";
  if (!sale.isActive) return "off";
  return sale.startDate && sale.startDate.getTime() > now ? "scheduled" : "running";
};

/** The products of a sale, or null when its category or collection is gone. Hidden products are in it too, for when they are shown. */
const readSaleProducts = async ({ scope, target }: Target): Promise<QueryFilter<Product> | null> => {
  if (scope === "all") return {};
  if (scope === "category") return (await CategoryModel.exists({ _id: target })) ? { category: target! } : null;
  const collection = await CollectionModel.findById(target);
  // A list of what is on sale cannot say what goes on sale.
  if (!collection || collection.sourceType === "sale") return null;
  const { isActive: _isActive, stock: _stock, ...filter } = buildProductFilterForCollection(collection, ownPriceExpression);
  return filter;
};

const checkTarget = async (input: Target) => {
  if (await readSaleProducts(input)) return;
  throw new ApiError(400, input.scope === "category" ? "This category does not exist any more" : "This collection cannot be used. Choose one that is not made of products on sale");
};

// The largest one comes last, so it wins when a product is in more than one sale.
const readRunningSales = async () =>
  (await SaleModel.find({ isActive: true }).sort({ percent: 1, _id: 1 }).lean()).filter((sale) => saleStatus(sale) === "running");

const pricesOf = (sales: Sale[]) => JSON.stringify(sales.map(({ _id, name, percent, scope, target, endDate }) => [_id, name, percent, scope, target, endDate]));

/** Gives products the prices of the running sales, and all others their own. Returns how many somebody else was changing meanwhile. */
const writePrices = async (sales: Sale[], productId?: string) => {
  const only: QueryFilter<Product> = productId ? { _id: productId } : {};
  const saleOf = new Map<string, RunningSale>();
  for (const sale of sales) {
    const filter = await readSaleProducts(sale);
    if (!filter) continue;
    const running = { id: String(sale._id), name: sale.name, percent: sale.percent, endDate: sale.endDate ?? null };
    for (const id of await ProductModel.distinct("_id", { $and: [filter, only] })) saleOf.set(String(id), running);
  }

  const products = await ProductModel.find({ $and: [only, { $or: [{ _id: { $in: [...saleOf.keys()] } }, { "sale.id": { $exists: true } }] }] })
    .select("price discountPrice variants.id variants.price variants.discountPrice saleEndsAt sale updatedAt")
    .lean();
  const storeId = new Types.ObjectId(requireStoreId());
  const writes = products.flatMap((product) => {
    const changes = salePriceChanges(product as PricedProduct, saleOf.get(String(product._id)) ?? null);
    // Only when nobody saved or bought it since it was read: the sizes are named by their place in the list.
    return changes ? [{ updateOne: { filter: { _id: product._id, storeId, updatedAt: product.updatedAt }, update: { $set: changes } } }] : [];
  });

  let written = 0;
  for (let start = 0; start < writes.length; start += productsAtOnce) {
    written += (await ProductModel.bulkWrite(writes.slice(start, start + productsAtOnce), { ordered: false })).matchedCount;
  }
  return writes.length - written;
};

/**
 * Makes every price of this store right for this moment. Safe to repeat, and to run twice at once.
 * With a product id it only looks at that one, for when it was just added or changed.
 */
export const applySales = async (productId?: string): Promise<boolean> => {
  for (let tries = 0; tries < maxTries; tries += 1) {
    const sales = await readRunningSales();
    // Most of the time there is no sale, and a product that was just saved has its own prices.
    if (productId && !sales.length) return true;
    const skipped = await writePrices(sales, productId);
    const salesNow = await readRunningSales();
    // Somebody bought something, or changed a sale, in between: look again.
    if (skipped || pricesOf(sales) !== pricesOf(salesNow)) continue;

    if (!productId) {
      const running = salesNow.map((sale) => sale._id);
      await SaleModel.updateMany({ _id: { $in: running }, isApplied: false }, { isApplied: true });
      await SaleModel.updateMany({ _id: { $nin: running }, isApplied: true }, { isApplied: false });
    }
    return true;
  }
  logger.warn("Sale prices are not complete yet, trying again within a minute", { storeId: requireStoreId() });
  return false;
};

/** Takes the sale's prices off one product, so that what the owner saves next are its own prices. */
export const takeOffSale = async (productId: string) => {
  for (let tries = 0; tries < maxTries; tries += 1) if (!(await writePrices([], productId))) return;
  throw new ApiError(409, "Somebody is changing this product. Please try again");
};

/** Every store with a sale that should start or stop now. */
export const runDueSales = async (now = new Date()) => {
  const storeIds = await SaleModel.distinct("storeId", {
    $or: [
      { isApplied: false, isActive: true, $and: [{ $or: [{ startDate: null }, { startDate: { $lte: now } }] }, { $or: [{ endDate: null }, { endDate: { $gte: now } }] }] },
      { isApplied: true, $or: [{ isActive: false }, { endDate: { $lt: now } }] }
    ]
  }).setOptions({ skipTenantScope: true });

  for (const storeId of storeIds.map(String)) {
    try {
      await tenantContextStorage.run({ storeId, role: null, userId: null, isPlatformAdmin: false }, async () => {
        await applySales();
      });
      forgetPublicAnswers(storeId);
      logger.info("Sales started or ended", { storeId });
    } catch (error) {
      // One store must not hold up the others. The next minute tries again.
      logger.error("Sale prices could not be changed", { storeId, error: error instanceof Error ? error.message : String(error) });
    }
  }
};

/** Looks once a minute, and right after the server starts, whether a sale begins or ends. */
export const startSaleClock = (everyMs = 60 * 1000) => {
  let isBusy = false;
  const look = async () => {
    if (isBusy) return;
    isBusy = true;
    try {
      await runDueSales();
    } catch (error) {
      logger.warn("The sale clock could not reach the database", { error: error instanceof Error ? error.message : String(error) });
    } finally {
      isBusy = false;
    }
  };
  void look();
  return setInterval(() => void look(), everyMs).unref();
};

const readTargetNames = async (sales: Sale[]) => {
  const idsOf = (scope: Sale["scope"]) => sales.filter((sale) => sale.scope === scope).map((sale) => sale.target);
  const [categories, collections] = await Promise.all([
    CategoryModel.find({ _id: { $in: idsOf("category") } }).select("name").lean(),
    CollectionModel.find({ _id: { $in: idsOf("collection") } }).select("name").lean()
  ]);
  return new Map([...categories, ...collections].map(({ _id, name }) => [String(_id), name]));
};

/** The biggest discounts shoppers can get now, in percent, to compare with what banners and messages promise. */
export const getRealOffers = async () => {
  const now = new Date();
  const isRunning = { isActive: true, $and: [{ $or: [{ startDate: null }, { startDate: { $lte: now } }] }, { $or: [{ endDate: null }, { endDate: { $gte: now } }] }] };
  const [products, coupons, sets] = await Promise.all([
    ProductModel.find({ isActive: true, $or: [{ discountPrice: { $ne: null } }, { "variants.discountPrice": { $gte: 0 } }] }).select("price discountPrice variants.price variants.discountPrice variants.enabled").lean(),
    CouponModel.find({ ...isRunning, discountType: "percentage" }).select("discountValue").lean(),
    OfferModel.find({ ...isRunning, kind: { $in: ["set", "first"] }, percent: { $gt: 0 } }).select("percent").lean()
  ]);
  return { products: Math.max(biggestDiscount(products), ...sets.map(({ percent }) => percent ?? 0)), codes: Math.max(0, ...coupons.map((coupon) => coupon.discountValue)) };
};

export const listSales = async () => {
  const sales = await SaleModel.find().sort({ createdAt: -1 }).limit(50).lean();
  const names = await readTargetNames(sales);

  return Promise.all(
    sales.map(async (sale) => {
      const status = saleStatus(sale);
      const filter = status === "ended" ? null : await readSaleProducts(sale);
      return {
        ...sale,
        status,
        /** Empty when the sale is on everything, or its category or collection was deleted. */
        targetName: names.get(String(sale.target)) ?? "",
        productCount: filter ? await ProductModel.countDocuments({ $and: [filter, { isActive: true }] }) : 0
      };
    })
  );
};

const readSale = async (id: string) => {
  const sale = await SaleModel.findById(id);
  if (!sale) throw new ApiError(404, "Sale not found");
  return sale;
};

const toTarget = (input: Target): Target => ({ scope: input.scope, target: input.scope === "all" ? null : input.target });

export const createSale = async (input: CreateSaleInput) => {
  const target = toTarget(input as unknown as Target);
  await checkTarget(target);
  const sale = await SaleModel.create(await withStoreDays({ ...input, ...target }));
  await applySales();
  return readSale(sale.id);
};

export const updateSale = async (id: string, input: UpdateSaleInput) => {
  const sale = await readSale(id);
  const changes = await withStoreDays(input);
  sale.set(changes);
  if (input.scope || input.target !== undefined) {
    const target = toTarget(sale);
    await checkTarget(target);
    sale.set(target);
  }
  if (sale.startDate && sale.endDate && sale.endDate < sale.startDate) throw new ApiError(400, "The last day must be after the first day");
  await sale.save();
  await applySales();
  return readSale(id);
};

export const deleteSale = async (id: string) => {
  const sale = await readSale(id);
  if (sale.isActive) {
    sale.isActive = false;
    await sale.save();
  }
  // The prices first: without the sale, nobody would know that they have to go back.
  if (!(await applySales())) throw new ApiError(503, "The sale is off, but it could not be deleted yet. Please try again in a minute");
  await sale.deleteOne();
};

/** What a sale would do, before it starts. */
export const previewSale = async (input: SalePreviewInput) => {
  const target = toTarget(input as unknown as Target);
  await checkTarget(target);
  const filter: QueryFilter<Product> = { $and: [(await readSaleProducts(target))!, { isActive: true }] };
  const products = await ProductModel.find(filter).select("name images price discountPrice sale").sort({ isFeatured: -1, createdAt: -1 }).lean();
  const isCheaperAlready = (product: (typeof products)[number]) => {
    const own = ownPrices(product as PricedProduct).discountPrice;
    return own !== null && own <= reducedPrice(product.price, input.percent);
  };
  const reduced = products.filter((product) => !isCheaperAlready(product));

  return {
    productCount: products.length,
    /** These have a lower price of their own, which stays. */
    cheaperAlready: products.length - reduced.length,
    examples: reduced.slice(0, 3).map((product) => ({ id: product._id, name: product.name, image: product.images[0] ?? "", price: product.price, salePrice: reducedPrice(product.price, input.percent) }))
  };
};
