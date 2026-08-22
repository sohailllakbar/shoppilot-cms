import type { Types } from "mongoose";
import { tenantContextStorage } from "../context/tenant-context.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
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

type TopStoreRow = {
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

  const [orderSummary, productCount, customerCount, topStoreRows] = await runAcrossAllStores(() =>
    Promise.all([
      getOrderSummary(),
      ProductModel.countDocuments(),
      UserModel.countDocuments({ role: "customer" }),
      OrderModel.aggregate<TopStoreRow>([
        { $match: { status: "delivered" } },
        { $group: { _id: "$storeId", revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } },
        { $sort: { revenue: -1 } },
        { $limit: 5 }
      ])
    ])
  );

  const storesByStatus: Record<StoreStatus, number> = { pending: 0, active: 0, suspended: 0 };
  for (const row of storeStatusRows) {
    storesByStatus[row._id] = row.count;
  }

  const topStoreDocs = await StoreModel.find({ _id: { $in: topStoreRows.map((row) => row._id) } }).select("name slug");
  const topStoreById = new Map(topStoreDocs.map((store) => [store._id.toString(), store]));

  const topStores = topStoreRows.map((row) => {
    const store = topStoreById.get(row._id.toString());

    return {
      storeId: row._id.toString(),
      name: store?.name ?? "Unknown store",
      slug: store?.slug ?? "",
      revenue: roundMoney(row.revenue),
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
    topStores
  };
};
