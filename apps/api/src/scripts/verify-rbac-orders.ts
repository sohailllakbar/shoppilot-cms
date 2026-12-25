/**
 * Confirms RBAC Phase 2's enforcement on the Orders routes end-to-end
 * through real HTTP requests against a running API server (not just the
 * unit-tested tierCan() matrix) — proves the middleware is actually wired
 * into order.routes.ts in the right order for every tier. Creates a
 * disposable store with one real account per tier plus a real order, then
 * cleans up regardless of outcome.
 *
 * Requires the API dev server to already be running on API_BASE_URL
 * (defaults to http://localhost:4000).
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-rbac-orders.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { type StaffTier, UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const run = async () => {
  await connectDatabase();

  const store = await StoreModel.create({ name: "Verify RBAC Orders", slug: `verify-rbac-orders-${Date.now()}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const tokensByTier = new Map<StaffTier, string>();
      const usersByTier = new Map<StaffTier, InstanceType<typeof UserModel>>();
      for (const tier of ["owner", "manager", "staff", "viewer"] as const) {
        const user = await UserModel.create({
          name: `Verify ${tier}`,
          email: `verify-rbac-${tier}-${Date.now()}@example.invalid`,
          password: "VerifyPass123!",
          role: "store_admin",
          staffTier: tier,
          storeId: store._id
        });
        usersByTier.set(tier, user);
        tokensByTier.set(tier, signAuthToken({ userId: user.id, role: "store_admin", storeId: store.id }));
      }

      const ownerId = usersByTier.get("owner")!._id;
      const category = await CategoryModel.create({ name: "Verify Category", slug: "verify-category", createdBy: ownerId, updatedBy: ownerId });
      const product = await ProductModel.create({
        name: "Verify RBAC Product",
        slug: "verify-rbac-product",
        category: category._id,
        price: 1000,
        stock: 20,
        sku: `VERIFY-RBAC-${Date.now()}`,
        createdBy: ownerId,
        updatedBy: ownerId
      });

      const call = async (tier: StaffTier, method: string, path: string, body?: unknown) => {
        const res = await fetch(`${API_BASE_URL}${path}`, {
          method,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokensByTier.get(tier)}` },
          body: body ? JSON.stringify(body) : undefined
        });
        return res.status;
      };

      // Every tier can view the order list.
      for (const tier of ["owner", "manager", "staff", "viewer"] as const) {
        assert((await call(tier, "GET", "/api/orders")) === 200, `${tier} can GET /api/orders (200)`);
      }

      // This route accepts prices and payment status from the caller, so a
      // stranger, a viewer and a staff member must all be refused.
      const placeOrder = (token?: string) =>
        fetch(`${API_BASE_URL}/api/orders`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({
            customerName: "RBAC Verify Buyer",
            customerEmail: "rbac-verify-buyer@example.invalid",
            customerPhone: "0000000000",
            shippingAddress: "1 Verify Street",
            items: [{ product: product.id, name: product.name, price: 1000, quantity: 1 }],
            deliveryFee: 0,
            discount: 0,
            paymentMethod: "cash_on_delivery"
          })
        });
      assert((await placeOrder()).status === 401, "a stranger cannot create an order with their own prices (401)");
      assert((await placeOrder(tokensByTier.get("viewer"))).status === 403, "viewer is denied POST /api/orders (403)");
      assert((await placeOrder(tokensByTier.get("staff"))).status === 403, "staff is denied POST /api/orders (403)");
      const orderRes = await placeOrder(tokensByTier.get("manager"));
      assert(orderRes.status === 201, "manager can create an order (201)");
      const orderBody = (await orderRes.json()) as { data: { order: { _id: string } } };
      const orderId = orderBody.data.order._id;

      // Viewer cannot update order status; owner/manager/staff can.
      assert((await call("viewer", "PATCH", `/api/orders/${orderId}/status`, { status: "confirmed" })) === 403, "viewer is denied PATCH .../status (403)");
      assert((await call("staff", "PATCH", `/api/orders/${orderId}/status`, { status: "confirmed" })) === 200, "staff CAN update order status (200)");
      assert((await call("manager", "PATCH", `/api/orders/${orderId}/status`, { status: "processing" })) === 200, "manager can update order status (200)");
      assert((await call("owner", "PATCH", `/api/orders/${orderId}/status`, { status: "shipped" })) === 200, "owner can update order status (200)");

      // Only owner/manager can delete an order — staff and viewer are denied.
      assert((await call("viewer", "DELETE", `/api/orders/${orderId}`)) === 403, "viewer is denied DELETE (403)");
      assert((await call("staff", "DELETE", `/api/orders/${orderId}`)) === 403, "staff is denied DELETE — not even staff can do the destructive action (403)");
      assert((await call("manager", "DELETE", `/api/orders/${orderId}`)) === 200, "manager CAN delete an order (200)");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .catch((error) => {
    logger.error("verify-rbac-orders failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
