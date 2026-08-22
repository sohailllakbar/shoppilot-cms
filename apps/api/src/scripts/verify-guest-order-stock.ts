/**
 * Confirms the public/guest order-creation path (order.service.ts
 * createOrder, used by unauthenticated POST /api/orders) now validates and
 * decrements stock exactly like the authenticated cart checkout does — it
 * previously did neither, letting guest orders oversell indefinitely.
 * Creates real data in a disposable store, asserts against the live DB,
 * then cleans up regardless of outcome.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-guest-order-stock.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { NotificationModel } from "../models/notification.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { createOrder } from "../services/order.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const orderItems = (productId: string, name: string, quantity: number) => [
  { product: productId, name, price: 1000, quantity, image: "", selectedOptions: [], variantId: "", variantTitle: "", sku: "" }
];

const baseOrderInput = {
  customerName: "Guest Buyer",
  customerEmail: "guest-stock-verify@example.invalid",
  customerPhone: "0000000000",
  shippingAddress: "1 Verify Street",
  deliveryFee: 0,
  discount: 0,
  paymentMethod: "cash_on_delivery" as const,
  paymentStatus: "unpaid" as const,
  status: "pending" as const
};

const run = async () => {
  await connectDatabase();

  const store = await StoreModel.create({ name: "Verify Guest Order Stock", slug: `verify-guest-stock-${Date.now()}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const admin = await UserModel.create({ name: "Verify Admin", email: `verify-guest-stock-admin-${Date.now()}@example.invalid`, password: "VerifyPass123!", role: "store_admin", storeId: store._id });
      const category = await CategoryModel.create({ name: "Verify Category", slug: "verify-category", createdBy: admin._id, updatedBy: admin._id });

      // --- 1. A normal-quantity guest order actually decrements stock ---
      const product = await ProductModel.create({
        name: "Verify Guest Stock Product",
        slug: "verify-guest-stock-product",
        category: category._id,
        price: 1000,
        stock: 10,
        sku: `VERIFY-GUEST-STOCK-${Date.now()}`,
        createdBy: admin._id,
        updatedBy: admin._id
      });

      await createOrder({ ...baseOrderInput, items: orderItems(product.id, product.name, 3) });

      const afterFirstOrder = await ProductModel.findById(product._id);
      assert(afterFirstOrder?.stock === 7, `guest order decremented stock (10 -> 7), got ${afterFirstOrder?.stock}`);

      // --- 2. Oversell is rejected, and rejection leaves no partial order or stock change ---
      const ordersBeforeOversell = await OrderModel.countDocuments({});
      let oversellRejected = false;
      try {
        await createOrder({ ...baseOrderInput, items: orderItems(product.id, product.name, 999) });
      } catch (error) {
        oversellRejected = error instanceof Error && /available in stock/i.test(error.message);
      }
      assert(oversellRejected, "ordering more than available stock is rejected with a clear error");

      const afterOversellAttempt = await ProductModel.findById(product._id);
      assert(afterOversellAttempt?.stock === 7, `a rejected oversell leaves stock unchanged (still 7), got ${afterOversellAttempt?.stock}`);

      const ordersAfterOversell = await OrderModel.countDocuments({});
      assert(ordersAfterOversell === ordersBeforeOversell, "a rejected oversell creates no order document (atomic — transaction rolled back)");

      // --- 3. Variant-aware: decrements the specific variant, not the stale top-level field ---
      const variantProduct = await ProductModel.create({
        name: "Verify Guest Stock Variant Product",
        slug: "verify-guest-stock-variant-product",
        category: category._id,
        price: 1000,
        stock: 999,
        sku: `VERIFY-GUEST-STOCK-VAR-${Date.now()}`,
        createdBy: admin._id,
        updatedBy: admin._id,
        options: [{ id: "size", name: "Size", key: "size", choices: [{ id: "s", label: "S", value: "s" }] }],
        variants: [{ id: "v1", title: "S", optionSignature: "size:s", stock: 4, enabled: true, optionValues: [{ optionId: "size", optionLabel: "Size", valueId: "s", valueLabel: "S" }] }]
      });

      await createOrder({
        ...baseOrderInput,
        items: [{ product: variantProduct.id, name: variantProduct.name, price: 1000, quantity: 2, image: "", selectedOptions: [], variantId: "v1", variantTitle: "S", sku: "" }]
      });

      const afterVariantOrder = await ProductModel.findById(variantProduct._id);
      const updatedVariant = afterVariantOrder?.variants?.find((variant) => variant.id === "v1");
      assert(updatedVariant?.stock === 2, `the specific variant's stock is decremented (4 -> 2), got ${updatedVariant?.stock}`);
      // Matches checkout.service.ts's existing behavior: both the variant's own
      // stock and the top-level field decrement together (the top-level field
      // is never authoritative for a variant product — analytics.service.ts's
      // effectiveStockStage always sums enabled variants instead — but nothing
      // in this order-creation path is the place to change that).
      assert(afterVariantOrder?.stock === 997, `the top-level stock field decrements in lockstep too (999 -> 997), got ${afterVariantOrder?.stock}`);

      // --- 4. Low-stock crossing notification still fires from this path ---
      const crossingProduct = await ProductModel.create({
        name: "Verify Guest Stock Crossing Product",
        slug: "verify-guest-stock-crossing-product",
        category: category._id,
        price: 1000,
        stock: 6,
        sku: `VERIFY-GUEST-STOCK-CROSS-${Date.now()}`,
        createdBy: admin._id,
        updatedBy: admin._id
      });

      const beforeStockNotif = await NotificationModel.countDocuments({ category: "stock" });
      await createOrder({ ...baseOrderInput, items: orderItems(crossingProduct.id, crossingProduct.name, 2) });
      const afterStockNotif = await NotificationModel.countDocuments({ category: "stock" });
      assert(afterStockNotif === beforeStockNotif + 1, "a low-stock crossing (6 -> 4) via the guest order path fires a notification");
    });
  } finally {
    await NotificationModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await OrderModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await ProductModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await CategoryModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await UserModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteOne({ _id: store._id });
  }
};

run()
  .catch((error) => {
    logger.error("verify-guest-order-stock failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
