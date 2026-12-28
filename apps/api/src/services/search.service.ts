import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import type { StaffTier } from "../models/user.model.js";
import { tierCan } from "../utils/permissions.js";
import { phonePattern } from "../utils/phone-search.js";
import { listCustomers } from "./customer.service.js";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Below this, a regex scan across every collection is more noise than
// signal (e.g. a single letter would match almost every product) — the
// admin search box only fires a request once typing reaches this length.
const MIN_QUERY_LENGTH = 2;
const RESULTS_PER_GROUP = 5;

export type GlobalSearchResult = {
  query: string;
  products: Array<{ id: string; name: string; slug: string; image: string; price: number; stock: number }>;
  orders: Array<{ id: string; customerName: string; customerEmail: string; totalAmount: number; status: string; createdAt: Date }>;
  customers: Array<{ name: string; email: string }>;
};

const emptyResult = (query: string): GlobalSearchResult => ({ query, products: [], orders: [], customers: [] });

/** Finds only what this staff member may also open: an order packer sees orders, but no customer list. */
export const globalSearch = async (rawQuery: string, tier: StaffTier | null): Promise<GlobalSearchResult> => {
  const query = rawQuery.trim();

  if (query.length < MIN_QUERY_LENGTH) {
    return emptyResult(query);
  }

  const pattern = new RegExp(escapeRegex(query), "i");
  const phone = phonePattern(query);
  const orderIdSuffix = query.replace(/^ord-/i, "");
  const looksLikeOrderId = /^[a-f\d]{4,24}$/i.test(orderIdSuffix);

  const [products, orders, customers] = await Promise.all([
    tierCan(tier, "products", "view")
      ? ProductModel.find({ $or: [{ name: pattern }, { sku: pattern }] })
          .select("name slug images price discountPrice stock")
          .limit(RESULTS_PER_GROUP)
      : [],
    OrderModel.find({
      source: { $ne: "test" },
      $or: [
        { customerName: pattern },
        { customerEmail: pattern },
        ...(phone ? [{ customerPhone: phone }] : []),
        ...(looksLikeOrderId
          ? [
              {
                $expr: {
                  $regexMatch: { input: { $toString: "$_id" }, regex: `${escapeRegex(orderIdSuffix)}$`, options: "i" }
                }
              }
            ]
          : [])
      ]
    })
      .select("customerName customerEmail totalAmount status createdAt")
      .sort({ createdAt: -1 })
      .limit(RESULTS_PER_GROUP),
    tierCan(tier, "customers", "view")
      ? listCustomers({ search: query, show: "all", sort: "recent", page: 1, limit: RESULTS_PER_GROUP }).then((found) => found.customers)
      : []
  ]);

  return {
    query,
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0] ?? "",
      price: product.discountPrice ?? product.price,
      stock: product.stock
    })),
    orders: orders.map((order) => ({
      id: order.id,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      totalAmount: order.totalAmount,
      status: order.status,
      createdAt: order.createdAt
    })),
    customers: customers.map(({ name, email }) => ({ name, email }))
  };
};
