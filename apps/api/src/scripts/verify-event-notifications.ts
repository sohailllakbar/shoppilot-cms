/**
 * Confirms Phase E's event-driven notifications actually fire from the real
 * business events they claim to (F: new order via both order-creation
 * paths, new review, new contact message, low-stock threshold crossing) —
 * creates real data in a disposable store, checks the NotificationModel
 * afterwards, then cleans up regardless of outcome.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-event-notifications.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CartModel } from "../models/cart.model.js";
import { CategoryModel } from "../models/category.model.js";
import { ContactMessageModel } from "../models/contactMessage.model.js";
import { NotificationModel, type Notification } from "../models/notification.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { completeCheckout } from "../services/checkout.service.js";
import { createContactMessage } from "../services/contact.service.js";
import { createOrder } from "../services/order.service.js";
import { createReview } from "../services/review.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const latestNotification = async (category: Notification["category"]) =>
  NotificationModel.findOne({ category }).sort({ createdAt: -1 });

const run = async () => {
  await connectDatabase();

  const store = await StoreModel.create({ name: "Verify Event Notifications", slug: `verify-event-notif-${Date.now()}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const admin = await UserModel.create({ name: "Verify Admin", email: `verify-notif-admin-${Date.now()}@example.invalid`, password: "VerifyPass123!", role: "store_admin", storeId: store._id });
      const category = await CategoryModel.create({ name: "Verify Category", slug: "verify-category", createdBy: admin._id, updatedBy: admin._id });
      const product = await ProductModel.create({
        name: "Verify Notify Product",
        slug: "verify-notify-product",
        category: category._id,
        price: 1000,
        stock: 7,
        sku: `VERIFY-NOTIFY-${Date.now()}`,
        createdBy: admin._id,
        updatedBy: admin._id
      });
      const customer = await UserModel.create({ name: "Verify Customer", email: `verify-notif-customer-${Date.now()}@example.invalid`, password: "VerifyPass123!", role: "customer", storeId: store._id });

      // 1. Public/guest order-creation path (order.service.ts createOrder).
      const beforeOrderNotif = await NotificationModel.countDocuments({ category: "order" });
      await createOrder({
        customerName: "Guest Buyer",
        customerEmail: "guest-buyer@example.invalid",
        customerPhone: "0000000000",
        shippingAddress: "1 Verify Street",
        items: [{ product: product.id, name: product.name, price: 1000, quantity: 1, image: "", sku: product.sku, selectedOptions: [], variantId: "", variantTitle: "" }],
        deliveryFee: 0,
        discount: 0,
        paymentMethod: "cash_on_delivery",
        paymentStatus: "unpaid",
        status: "pending"
      });
      const afterOrderNotif = await NotificationModel.countDocuments({ category: "order" });
      assert(afterOrderNotif === beforeOrderNotif + 1, "createOrder (guest/public path) fires exactly one new-order notification");
      const orderNotif = await latestNotification("order");
      assert(orderNotif?.title === "New order: Rs 1,000" && orderNotif.message.includes("Guest Buyer"), "the new-order notification names the real customer");

      // 2. New review.
      const beforeReviewNotif = await NotificationModel.countDocuments({ category: "review" });
      await createReview({ product: product.id, customerName: "Verify Reviewer", customerEmail: "verify-reviewer@example.invalid", rating: 4, comment: "Solid product, would buy again." } as Parameters<typeof createReview>[0]);
      const afterReviewNotif = await NotificationModel.countDocuments({ category: "review" });
      assert(afterReviewNotif === beforeReviewNotif + 1, "createReview fires exactly one new-review notification");

      // 3. New contact message.
      const beforeContactNotif = await NotificationModel.countDocuments({ category: "contact" });
      await createContactMessage(
        { name: "Verify Sender", email: "verify-sender@example.invalid", subject: "Question about sizing", message: "Does this run true to size?" } as Parameters<typeof createContactMessage>[0],
        {}
      );
      const afterContactNotif = await NotificationModel.countDocuments({ category: "contact" });
      assert(afterContactNotif === beforeContactNotif + 1, "createContactMessage fires exactly one new-contact-message notification");

      // 4. Cart-based checkout (checkout.service.ts completeCheckout) — also
      // exercises the low-stock crossing: the guest order above left 6 (above
      // the threshold of 5), ordering 2 drops it to 4 (at-or-below), which must
      // fire a stock notification in addition to the order notification.
      await CartModel.create({
        storeId: store._id,
        user: customer._id,
        items: [{ product: product._id, name: product.name, price: 1000, quantity: 2, total: 2000, selectedOptions: [] }],
        subtotal: 2000,
        totalItems: 2
      });

      const beforeCheckoutOrderNotif = await NotificationModel.countDocuments({ category: "order" });
      const beforeStockNotif = await NotificationModel.countDocuments({ category: "stock" });

      await completeCheckout(customer.id, {
        customerName: "Verify Checkout Customer",
        customerEmail: "verify-checkout@example.invalid",
        customerPhone: "0000000000",
        shippingAddress: "2 Verify Street",
        paymentMethod: "cash_on_delivery"
      } as Parameters<typeof completeCheckout>[1]);

      const afterCheckoutOrderNotif = await NotificationModel.countDocuments({ category: "order" });
      const afterStockNotif = await NotificationModel.countDocuments({ category: "stock" });
      assert(afterCheckoutOrderNotif === beforeCheckoutOrderNotif + 1, "completeCheckout fires exactly one new-order notification");
      assert(afterStockNotif === beforeStockNotif + 1, "completeCheckout fires exactly one low-stock notification when a line crosses the threshold");

      const stockNotif = await latestNotification("stock");
      assert(stockNotif?.message.includes("4 units left") ?? false, `low-stock notification reports the correct remaining stock (6 - 2 = 4), got: "${stockNotif?.message}"`);
      assert(stockNotif?.priority === "high", "low-stock notification is priority: high");

      const updatedProduct = await ProductModel.findById(product._id);
      assert(updatedProduct?.stock === 4, "stock was actually decremented by the real checkout flow (6 -> 4)");

      // All notifications created above must be system-generated (no human author).
      const allNotifs = await NotificationModel.find({ _id: { $in: [orderNotif?._id, stockNotif?._id].filter(Boolean) } });
      assert(allNotifs.every((notif) => notif.createdBy === null), "event-driven notifications have no human createdBy");
    });
  } finally {
    await NotificationModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await CartModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await OrderModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await ReviewModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await ContactMessageModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await ProductModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await CategoryModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await UserModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteOne({ _id: store._id });
  }
};

run()
  .catch((error) => {
    logger.error("verify-event-notifications failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
