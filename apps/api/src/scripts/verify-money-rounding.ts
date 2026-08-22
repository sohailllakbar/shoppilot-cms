/**
 * Confirms F02's money-rounding fix holds through the real checkout and
 * guest-order flows against the live DB, not just in pure-function unit
 * tests — fractional prices and a percentage coupon are exactly the inputs
 * that used to drift under raw floating-point arithmetic. Creates real data
 * in a disposable store, asserts against the persisted Order document, then
 * cleans up regardless of outcome.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-money-rounding.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CartModel } from "../models/cart.model.js";
import { CategoryModel } from "../models/category.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { completeCheckout } from "../services/checkout.service.js";
import { createOrder } from "../services/order.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const isCleanCents = (value: number) => Number.isInteger(Math.round(value * 100));

const run = async () => {
  await connectDatabase();

  const store = await StoreModel.create({ name: "Verify Money Rounding", slug: `verify-money-${Date.now()}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const admin = await UserModel.create({ name: "Verify Admin", email: `verify-money-admin-${Date.now()}@example.invalid`, password: "VerifyPass123!", role: "store_admin", storeId: store._id });
      const category = await CategoryModel.create({ name: "Verify Category", slug: "verify-category", createdBy: admin._id, updatedBy: admin._id });
      const customer = await UserModel.create({ name: "Verify Customer", email: `verify-money-customer-${Date.now()}@example.invalid`, password: "VerifyPass123!", role: "customer", storeId: store._id });

      // Deliberately no delivery-fee threshold configured, and a fractional
      // price + fractional-yielding percentage discount — exactly the
      // combination that used to leave a drifted totalAmount in the DB.
      await SettingsModel.findOneAndUpdate({}, { $setOnInsert: { storeName: "Verify", storeEmail: "verify@example.invalid", supportEmail: "verify@example.invalid", primaryColor: "#000", secondaryColor: "#000", metaTitle: "Verify", metaDescription: "Verify", currency: "PKR", currencySymbol: "Rs", country: "PK", timezone: "UTC", language: "en", deliveryFee: 4.5 } }, { upsert: true, setDefaultsOnInsert: true });

      const product = await ProductModel.create({
        name: "Verify Money Product",
        slug: "verify-money-product",
        category: category._id,
        price: 19.99,
        stock: 50,
        sku: `VERIFY-MONEY-${Date.now()}`,
        createdBy: admin._id,
        updatedBy: admin._id
      });

      const coupon = await CouponModel.create({
        code: `VERIFYMONEY${Date.now()}`,
        title: "Verify percentage coupon",
        discountType: "percentage",
        discountValue: 15,
        createdBy: admin._id,
        updatedBy: admin._id
      });

      // --- 1. Guest order path (order.service.ts createOrder): fractional
      // price x quantity must land on a clean cent. ---
      const guestOrder = await createOrder({
        customerName: "Guest Money Buyer",
        customerEmail: "guest-money@example.invalid",
        customerPhone: "0000000000",
        shippingAddress: "1 Verify Street",
        items: [{ product: product.id, name: product.name, price: 19.99, quantity: 3, image: "", selectedOptions: [], variantId: "", variantTitle: "", sku: "" }],
        deliveryFee: 0,
        discount: 0,
        paymentMethod: "cash_on_delivery",
        paymentStatus: "unpaid",
        status: "pending"
      });

      assert(guestOrder.items[0]!.total === 59.97, `19.99 x 3 rounds to a clean 59.97, got ${guestOrder.items[0]!.total}`);
      assert(guestOrder.totalAmount === 59.97, `guest order totalAmount is clean, got ${guestOrder.totalAmount}`);
      assert(isCleanCents(guestOrder.totalAmount), "guest order totalAmount is an exact cent value");

      const persistedGuestOrder = await OrderModel.findById(guestOrder._id);
      assert(persistedGuestOrder?.totalAmount === 59.97, `the persisted (re-read from DB) totalAmount is still clean, got ${persistedGuestOrder?.totalAmount}`);

      // --- 2. Authenticated cart checkout (checkout.service.ts
      // completeCheckout): fractional price + percentage coupon + delivery
      // fee, chained through three separate roundMoney call sites. ---
      await CartModel.create({
        storeId: store._id,
        user: customer._id,
        items: [{ product: product._id, name: product.name, price: 19.99, quantity: 2, total: 39.98, selectedOptions: [] }],
        subtotal: 39.98,
        totalItems: 2
      });

      await completeCheckout(customer.id, {
        customerName: "Verify Checkout Customer",
        customerEmail: "verify-checkout-money@example.invalid",
        customerPhone: "0000000000",
        shippingAddress: "2 Verify Street",
        deliveryFee: 0,
        paymentMethod: "cash_on_delivery",
        couponCode: coupon.code
      });

      // Re-fetch by a distinguishing feature rather than trust the
      // in-memory return value — proves what's actually persisted.
      const persistedCheckoutOrder = await OrderModel.findOne({ customerEmail: "verify-checkout-money@example.invalid" });

      // subtotal 39.98, 15% discount = 5.997 -> rounds to 6.00, delivery 4.5
      // (no free-delivery threshold configured, so always charged) -> total
      // = 39.98 - 6.00 + 4.5 = 38.48
      assert(persistedCheckoutOrder?.subtotal === 39.98, `checkout subtotal is clean, got ${persistedCheckoutOrder?.subtotal}`);
      assert(persistedCheckoutOrder?.discount === 6, `15% of 39.98 rounds to a clean 6, got ${persistedCheckoutOrder?.discount}`);
      assert(persistedCheckoutOrder?.deliveryFee === 4.5, `delivery fee is clean, got ${persistedCheckoutOrder?.deliveryFee}`);
      assert(persistedCheckoutOrder?.totalAmount === 38.48, `checkout totalAmount (39.98 - 6 + 4.5) is clean, got ${persistedCheckoutOrder?.totalAmount}`);
      assert(isCleanCents(persistedCheckoutOrder?.totalAmount ?? NaN), "checkout totalAmount is an exact cent value");
    });
  } finally {
    await SettingsModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await CartModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await OrderModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await CouponModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await ProductModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await CategoryModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await UserModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteOne({ _id: store._id });
  }
};

run()
  .catch((error) => {
    logger.error("verify-money-rounding failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
