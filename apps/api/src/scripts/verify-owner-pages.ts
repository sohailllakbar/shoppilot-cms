/**
 * What the owner sets on the Coupons, Menu, Announcement bar, Home page and Dashboard pages, against a real
 * database: an offer lasts until midnight of its last day in the store's own time zone, saving one
 * switch leaves the rest alone, footer links reach the store, and a month begins at the store's midnight.
 *
 *   pnpm --filter @shoppilot/api run verify owner-pages
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { getSalesAnalytics } from "../services/analytics.service.js";
import { createAnnouncementItem, getPublicAnnouncementBar, updateAnnouncementBarSettings } from "../services/announcementBar.service.js";
import { createCoupon, updateCoupon } from "../services/coupon.service.js";
import { createNavigationItem, listActiveNavigationItems } from "../services/navigation.service.js";
import { createPageSection, listActivePageSections, reorderPageSections, updatePageSection } from "../services/pageSection.service.js";
import { listProducts } from "../services/product.service.js";
import { getStoreSettings } from "../services/settings.service.js";
import { logger } from "../utils/logger.js";
import { createAnnouncementItemSchema, updateAnnouncementBarSettingsSchema } from "../validations/announcementBar.validation.js";
import { createCouponSchema, updateCouponSchema } from "../validations/coupon.validation.js";
import { createNavigationItemSchema } from "../validations/navigation.validation.js";
import { createPageSectionSchema, updatePageSectionSchema } from "../validations/pageSection.validation.js";
import { listProductsSchema } from "../validators/product.validation.js";
import { removeTestStore } from "./removeTestStore.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const saveBar = (body: Record<string, unknown>) => updateAnnouncementBarSettings(updateAnnouncementBarSettingsSchema.parse({ body }).body);

const run = async () => {
  await connectDatabase();
  const store = await StoreModel.create({ name: "Verify Owner Pages", slug: `verify-owner-pages-${Date.now()}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const user = await UserModel.create({ name: "Verify Owner", email: `verify-owner-pages-${Date.now()}@example.invalid`, password: "VerifyPass123!", role: "store_admin", storeId: store._id });
      await getStoreSettings();
      await SettingsModel.updateOne({}, { $set: { timezone: "Asia/Karachi", freeDeliveryThreshold: 5000, currencySymbol: "Rs" } });

      // Pakistan is five hours ahead of London, so 31 December ends there at 18:59:59 London time.
      const lastMinute = "2026-12-31T18:59";
      const coupon = await createCoupon(createCouponSchema.parse({ body: { code: "verify10", title: "Verify", discountType: "percentage", discountValue: 10, startDate: "2026-12-01", endDate: "2026-12-31" } }).body);
      assert(coupon.startDate?.toISOString() === "2026-11-30T19:00:00.000Z", `a coupon starts at midnight in the store, got ${coupon.startDate?.toISOString()}`);
      assert(Boolean(coupon.endDate?.toISOString().startsWith(lastMinute)), `a coupon works until midnight of its last day, got ${coupon.endDate?.toISOString()}`);
      const paused = await updateCoupon(coupon.id, updateCouponSchema.parse({ params: { id: coupon.id }, body: { isActive: false } }).body);
      assert(paused.endDate?.getTime() === coupon.endDate?.getTime(), "switching a coupon off does not move its last day");

      await saveBar({ separator: "|", countdownLabel: "Sale ends in", countdownEndDate: "2026-12-31" });
      await saveBar({ isEnabled: false });
      await saveBar({ isEnabled: true });
      await createAnnouncementItem(createAnnouncementItemSchema.parse({ body: { text: "Free delivery over {free_delivery}" } }).body, user.id);
      const bar = await getPublicAnnouncementBar();
      assert(bar.settings.separator === "|" && bar.settings.countdownLabel === "Sale ends in", "switching the bar off and on keeps the owner's sign and countdown words");
      assert(Boolean(bar.settings.countdownEndDate?.startsWith(lastMinute)), `the countdown ends at midnight of its last day, got ${bar.settings.countdownEndDate}`);
      assert(bar.items[0]?.text === "Free delivery over Rs 5,000", `the bar shows the amount from Settings, got "${bar.items[0]?.text}"`);

      await createNavigationItem(createNavigationItemSchema.parse({ body: { label: "About us", location: "footer", linkType: "page", linkValue: "about" } }).body, user.id);
      const [footer, header] = await Promise.all([listActiveNavigationItems({ location: "footer" }), listActiveNavigationItems({ location: "header" })]);
      assert(footer.navigationItems.length === 1 && header.navigationItems.length === 0, "a footer link reaches the footer and only the footer");

      const addPart = (title: string) => createPageSection(createPageSectionSchema.parse({ body: { pageKey: "home", type: "content", title, sortOrder: 50 } }).body, user.id);
      const [first, second, third] = [await addPart("One"), await addPart("Two"), await addPart("Three")];
      await reorderPageSections({ pageKey: "home", ids: [third.id, first.id, second.id] }, user.id);
      await updatePageSection(third.id, updatePageSectionSchema.parse({ params: { id: third.id }, body: { title: "Three again" } }).body, user.id);
      const homePage = await listActivePageSections({ pageKey: "home" });
      assert(homePage.sections.map((section) => section.title).join() === "Three again,One,Two", "the home page keeps the owner's order, also after changing the words of a part");
      const stranger = await reorderPageSections({ pageKey: "home", ids: [first.id, store.id] }, user.id).then(() => "saved", () => "refused");
      assert(stranger === "refused", "a list with a section that is not this store's is refused");

      const category = await CategoryModel.create({ name: "Verify", slug: "verify", createdBy: user._id, updatedBy: user._id });
      const product = (name: string, stock: number) => ({ name, slug: name, sku: `${name}-${Date.now()}`, category: category._id, price: 1000, stock, createdBy: user._id, updatedBy: user._id });
      await ProductModel.create([product("verify-there", 3), product("verify-gone", 0)]);
      const soldOut = await listProducts(listProductsSchema.parse({ query: { soldOutOnly: "true" } }).query);
      assert(soldOut.items.length === 1 && soldOut.items[0]?.name === "verify-gone", "the Sold out filter finds the product without stock and nothing else");

      const order = await OrderModel.create({
        customerName: "Verify Customer",
        customerEmail: "verify@example.invalid",
        customerPhone: "0000000000",
        shippingAddress: "123 Verify Street",
        items: [{ product: store._id, name: "Verify Item", price: 1000, quantity: 1, total: 1000 }],
        subtotal: 1000,
        deliveryFee: 0,
        discount: 0,
        totalAmount: 1000,
        paymentMethod: "cash_on_delivery",
        paymentStatus: "paid",
        status: "delivered",
        source: "storefront"
      });
      // Half past one at night on 1 January in Pakistan is still 31 December in London.
      await OrderModel.collection.updateOne({ _id: order._id }, { $set: { createdAt: new Date("2025-12-31T20:30:00.000Z") } });
      const [oldYear, newYear, january] = await Promise.all([
        getSalesAnalytics({ period: "monthly", year: 2025, month: 1 }),
        getSalesAnalytics({ period: "monthly", year: 2026, month: 1 }),
        getSalesAnalytics({ period: "daily", year: 2026, month: 1 })
      ]);
      assert(oldYear.totalOrders === 0, "a sale after the store's midnight does not count for the old year");
      assert(newYear.chartData[0]?.revenue === 1000, "it counts for January");
      assert(january.chartData[0]?.orders === 1, "and for the first day of January");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .catch((error) => {
    logger.error("verify-owner-pages failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
