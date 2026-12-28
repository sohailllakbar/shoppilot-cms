import type { Types } from "mongoose";
import { tenantContextStorage } from "../context/tenant-context.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { type StoreStatus, StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { roundMoney } from "../utils/money.js";
import { getOrderSummary } from "./order.service.js";

/**
 * Runs a task with tenant scoping bypassed entirely, so tenant-scoped models
 * (Order, Product, User, ...) return data across every store instead of one.
 * Only ever used here, for the platform-wide dashboard — nowhere else should
 * need to see across stores at once.
 */
const runAcrossAllStores = <TResult>(task: () => Promise<TResult>) =>
  tenantContextStorage.run(
    { storeId: null, role: "platform_admin", userId: null, isPlatformAdmin: true, bypassTenantScope: true },
    task
  );

type StoreRow = {
  _id: Types.ObjectId;
  revenue: number;
  orders: number;
};

export const getPlatformOverview = async () => {
  // Store isn't tenant-scoped (see store.model.ts), so this one runs with no
  // special context. Everything else below reads Order/Product/User, which
  // *are* tenant-scoped — those all have to be constructed synchronously
  // inside a single runAcrossAllStores() call (one Promise.all, not one
  // runAcrossAllStores() per query) so Node's AsyncLocalStorage context is
  // still active at the moment each query actually executes. Splitting them
  // into separate runAcrossAllStores() calls silently loses the context by
  // the time Promise.all's own .then() triggers each query's execution.
  const storeStatusRows = await StoreModel.aggregate<{ _id: StoreStatus; count: number }>([
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]);

  const [orderSummary, productCount, customerCount, storeRows, moneySettings] = await runAcrossAllStores(() =>
    Promise.all([
      getOrderSummary(),
      ProductModel.countDocuments(),
      UserModel.countDocuments({ role: "customer" }),
      OrderModel.aggregate<StoreRow>([
        { $match: { status: "delivered" } },
        { $group: { _id: "$storeId", revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } },
        // By orders first: 100 dollars and 100 rupees are not the same, so the amounts cannot be compared.
        { $sort: { orders: -1, revenue: -1 } }
      ]),
      SettingsModel.find().select("storeId currency currencySymbol").lean()
    ])
  );

  const storesByStatus: Record<StoreStatus, number> = { pending: 0, active: 0, suspended: 0 };
  for (const row of storeStatusRows) {
    storesByStatus[row._id] = row.count;
  }

  const moneyOf = new Map(moneySettings.map((settings) => [String(settings.storeId), settings]));
  const symbolOf = (row: StoreRow) => moneyOf.get(String(row._id))?.currencySymbol || "Rs";

  // One amount for each currency. Adding them up would give a number that means nothing.
  const sales = new Map<string, { currency: string; symbol: string; revenue: number; orders: number }>();
  for (const row of storeRows) {
    const currency = moneyOf.get(String(row._id))?.currency || "PKR";
    const known = sales.get(currency) ?? { currency, symbol: symbolOf(row), revenue: 0, orders: 0 };
    sales.set(currency, { ...known, revenue: roundMoney(known.revenue + row.revenue), orders: known.orders + row.orders });
  }

  const topStoreRows = storeRows.slice(0, 5);
  const topStoreDocs = await StoreModel.find({ _id: { $in: topStoreRows.map((row) => row._id) } }).select("name slug");
  const topStoreById = new Map(topStoreDocs.map((store) => [store._id.toString(), store]));

  const topStores = topStoreRows.map((row) => {
    const store = topStoreById.get(row._id.toString());

    return {
      storeId: row._id.toString(),
      name: store?.name ?? "Unknown store",
      slug: store?.slug ?? "",
      revenue: roundMoney(row.revenue),
      currencySymbol: symbolOf(row),
      orders: row.orders
    };
  });

  return {
    stores: {
      total: storesByStatus.pending + storesByStatus.active + storesByStatus.suspended,
      byStatus: storesByStatus
    },
    orderSummary,
    productCount,
    customerCount,
    sales: [...sales.values()].sort((first, second) => second.orders - first.orders),
    topStores
  };
};
