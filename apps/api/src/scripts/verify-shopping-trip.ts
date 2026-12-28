/**
 * Walks through whole shopping trips the way a phone and the admin do it, over real HTTP: a guest and
 * a signed-in shopper, a coupon, delivery by city, tax, payment, invoice, tracking, a return and a
 * cancellation. Every total is written out by hand here and must be the same in the store, the admin
 * and the invoice, and at the end every piece of stock must be back where it started.
 * Works in its own temporary store and removes it afterwards, so it can run as often as you like.
 *
 *   pnpm --filter @shoppilot/api run verify shopping
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
  logger.info(`PASSED: ${message}`);
};

type Money = { subtotal: number; discount: number; deliveryFee: number; taxTotal: number; totalAmount: number };
type OrderAnswer = Money & { _id: string; couponCode: string; status: string; paymentStatus: string; refundedAmount: number };
type InvoiceAnswer = { _id: string; grandTotal: number; amountPaid: number; amountDue: number; invoiceStatus: string; paymentStatus: string };

const moneyOf = ({ subtotal, discount, deliveryFee, taxTotal, totalAmount }: Money): Money => ({ subtotal, discount, deliveryFee, taxTotal, totalAmount });
const invoiceMoneyOf = ({ grandTotal, amountPaid, amountDue, invoiceStatus }: InvoiceAnswer) => ({ grandTotal, amountPaid, amountDue, invoiceStatus });

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Shopping Trip", slug: `verify-shopping-trip-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Verify Owner", email: `verify-trip-owner-${stamp}@example.invalid`, password: `Trip-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const by = { createdBy: owner._id, updatedBy: owner._id };
      const category = await CategoryModel.create({ name: "Dresses", slug: "dresses", ...by });
      const size = (id: string, label: string) => ({ optionId: "size", optionLabel: "Size", valueId: id, valueLabel: label });
      const variant = (id: string, label: string) => ({ id: `dress-${id}`, title: label, optionSignature: `size:${id}`, optionValues: [size(id, label)], stock: 5 });
      const dress = await ProductModel.create({ name: "Lawn Dress", slug: "lawn-dress", category: category._id, price: 2000, stock: 10, sku: `TRIP-DRESS-${stamp}`, sizes: ["Small", "Medium"], variants: [variant("s", "Small"), variant("m", "Medium")], ...by });
      const scarf = await ProductModel.create({ name: "Plain Scarf", slug: "plain-scarf", category: category._id, price: 1000, stock: 8, sku: `TRIP-SCARF-${stamp}`, ...by });

      const send = async <T>(method: string, path: string, body?: unknown, token?: string) => {
        const response = await fetch(`${API_BASE_URL}${path}`, {
          method,
          headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: body ? JSON.stringify(body) : undefined
        });
        const answer = (await response.json()) as { message?: string; data?: T };
        return { status: response.status, message: answer.message ?? "", data: answer.data as T };
      };
      const must = async <T>(method: string, path: string, body?: unknown, token?: string) => {
        const answer = await send<T>(method, path, body, token);
        if (answer.status >= 400) throw new Error(`FAILED: ${method} ${path} answered ${answer.status}: ${answer.message}`);
        return answer.data;
      };
      const ownerToken = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
      const admin = <T>(method: string, path: string, body?: unknown) => must<T>(method, path, body, ownerToken);

      await admin("PATCH", "/api/settings", { deliveryFee: 250, freeDeliveryThreshold: 10000, taxEnabled: true, returnDays: 7 });
      await admin("POST", "/api/shipping/zones", { name: "Karachi", cities: ["Karachi"], baseShippingFee: 150 });
      await admin("POST", "/api/tax/rules", { name: "GST", ruleType: "gst", rate: 10 });
      const { coupon } = await admin<{ coupon: { _id: string } }>("POST", "/api/coupons", { code: "SAVE10", title: "10% off", discountType: "percentage", discountValue: 10, usageLimit: 5 });
      await admin("POST", "/api/inventory", { product: dress.id, variantId: "dress-m", quantity: 5 });
      await admin("POST", "/api/inventory", { product: scarf.id, quantity: 8 });

      /** What shoppers can buy, what the Inventory page says, and how often the coupon was used. */
      const counts = async () => {
        const [products, inventory, coupons] = await Promise.all([
          ProductModel.find().select("slug stock variants.id variants.stock").lean(),
          admin<{ inventory: Array<{ variantId: string; quantity: number }> }>("GET", "/api/inventory?page=1&limit=10"),
          admin<{ coupon: { usedCount: number } }>("GET", `/api/coupons/${coupon._id}`)
        ]);
        const product = (slug: string) => products.find((item) => item.slug === slug)!;
        const record = (variantId: string) => inventory.inventory.find((item) => item.variantId === variantId)?.quantity;
        return {
          dress: product("lawn-dress").stock,
          medium: product("lawn-dress").variants.find((item) => item.id === "dress-m")!.stock,
          scarf: product("plain-scarf").stock,
          inventoryPage: [record("dress-m"), record("")],
          couponUses: coupons.coupon.usedCount
        };
      };
      const start = await counts();
      same(start, { dress: 10, medium: 5, scarf: 8, inventoryPage: [5, 8], couponUses: 0 }, "the store starts with full shelves and an unused coupon");

      // --- 1. A guest buys two dresses and a scarf with a coupon ---
      const guestBag = await must<{ guestToken: string }>("POST", "/api/cart", { product: dress.id, quantity: 2, selectedOptions: [size("m", "Medium")], selectedVariantId: "dress-m" });
      const guest = guestBag.guestToken;
      await must("POST", "/api/cart", { product: scarf.id, quantity: 1 }, guest);
      const noSize = await send("POST", "/api/cart", { product: dress.id, quantity: 1 }, guest);
      same(noSize.status, 400, "a dress without a size is not accepted");
      const tooMany = await send("POST", "/api/cart", { product: scarf.id, quantity: 99 }, guest);
      same(tooMany.status, 400, "more pieces than there are is not accepted");

      // 2 x 2000 + 1000 = 5000; 10% off = 500; Karachi = 150; 10% tax on 4500 = 450.
      const guestTotals: Money = { subtotal: 5000, discount: 500, deliveryFee: 150, taxTotal: 450, totalAmount: 5100 };
      const basket = { couponCode: "save10", city: "karachi", paymentMethod: "cash_on_delivery" };
      const summary = await must<Omit<Money, "taxTotal"> & { tax: { added: number } }>("POST", "/api/checkout/summary", basket, guest);
      same(moneyOf({ ...summary, taxTotal: summary.tax.added }), guestTotals, "the checkout page shows the right total");

      const person = { customerName: "Ayesha Khan", customerEmail: "ayesha@example.invalid", customerPhone: "0300 1234567", shippingAddress: "House 1, Street 2" };
      const oldPrice = await send("POST", "/api/checkout", { ...person, ...basket, expectedTotal: 5000 }, guest);
      same(oldPrice.status, 409, "an order is not placed when the shopper saw another total");
      const { order: placed } = await must<{ order: OrderAnswer }>("POST", "/api/checkout", { ...person, ...basket, expectedTotal: 5100 }, guest);
      same(moneyOf(placed), guestTotals, "the guest's order has the same total");
      const orderPath = `/api/orders/${placed._id}`;
      const readOrder = async () => (await admin<{ order: OrderAnswer }>("GET", orderPath)).order;
      const inAdmin = await readOrder();
      same([moneyOf(inAdmin), inAdmin.couponCode], [guestTotals, "SAVE10"], "the admin shows the same total and the coupon");
      const afterGuest = { dress: 8, medium: 3, scarf: 7, inventoryPage: [3, 7], couponUses: 1 };
      same(await counts(), afterGuest, "stock went down everywhere and the coupon counts one use");
      const again = await send("POST", "/api/checkout", { ...person, ...basket }, guest);
      same(again.status, 400, "sending the same bag twice does not order twice");

      // --- 2. Editing an inventory record does not bring sold pieces back ---
      const { inventory } = await admin<{ inventory: Array<{ _id: string; variantId: string }> }>("GET", "/api/inventory?page=1&limit=10");
      const scarfRecord = inventory.find((item) => item.variantId === "")!;
      await admin("PATCH", `/api/inventory/${scarfRecord._id}`, { lowStockThreshold: 2 });
      same(await counts(), afterGuest, "changing the low stock warning leaves the stock alone");

      // --- 3. Invoice, payment and tracking ---
      const invoicePath = `/api/invoices/order/${placed._id}`;
      const { invoice } = await admin<{ invoice: InvoiceAnswer }>("POST", invoicePath);
      same(invoiceMoneyOf(invoice), { grandTotal: 5100, amountPaid: 0, amountDue: 5100, invoiceStatus: "issued" }, "the invoice asks for the same total");
      const { invoice: secondInvoice } = await admin<{ invoice: InvoiceAnswer }>("POST", invoicePath);
      same(secondInvoice._id, invoice._id, "asking twice does not make a second invoice");
      const readInvoice = async (id: string) => invoiceMoneyOf((await admin<{ invoice: InvoiceAnswer }>("GET", `/api/invoices/${id}`)).invoice);
      await admin("PATCH", `${orderPath}/mark-paid`, {});
      same(await readInvoice(invoice._id), { grandTotal: 5100, amountPaid: 5100, amountDue: 0, invoiceStatus: "paid" }, "paying the order pays the invoice");
      await admin("PATCH", `${orderPath}/undo-payment`);
      same(await readInvoice(invoice._id), { grandTotal: 5100, amountPaid: 0, amountDue: 5100, invoiceStatus: "issued" }, "taking the payment back opens the invoice again");
      await admin("PATCH", `${orderPath}/mark-paid`, {});

      const who = { orderNumber: `ORD-${placed._id.slice(-6)}`, phone: "+92 300 1234567" };
      const stranger = await send("POST", "/api/orders/track", { ...who, phone: "0300 7654321" });
      same(stranger.status, 404, "another phone number cannot follow the order");
      for (const status of ["confirmed", "processing", "shipped", "delivered"]) await admin("PATCH", `${orderPath}/status`, { status });
      const { order: tracked } = await must<{ order: { status: string; totalAmount: number; returns: { canAsk: boolean } } }>("POST", "/api/orders/track", who);
      same([tracked.status, tracked.totalAmount, tracked.returns.canAsk], ["delivered", 5100, true], "tracking shows the delivered order, its total and the return button");

      // --- 4. One dress comes back ---
      await must("POST", "/api/orders/track/return", { ...who, requestType: "return", reason: "size_issue", items: [{ index: 0, quantity: 1 }] });
      const secondReturn = await send("POST", "/api/orders/track/return", { ...who, requestType: "return", reason: "size_issue", items: [{ index: 0, quantity: 1 }] });
      same(secondReturn.status, 409, "a second request for the same order is refused");
      const { requests } = await admin<{ requests: Array<{ _id: string; requestedRefundAmount: number }> }>("GET", `/api/returns/order/${placed._id}`);
      const request = requests[0]!;
      // One dress is 2000 of 5000, so it carries that share of the 4950 paid for goods and tax.
      same(request.requestedRefundAmount, 1980, "the refund is what the shopper really paid for the dress");
      await admin("PATCH", `/api/returns/${request._id}/approve`, { approvedRefundAmount: 1980 });
      await admin("PATCH", `/api/returns/${request._id}/mark-received`, { itemCondition: "unopened", restockAllowed: true });
      const receivedAgain = await send("PATCH", `/api/returns/${request._id}/mark-received`, { itemCondition: "unopened", restockAllowed: true }, ownerToken);
      same(receivedAgain.status, 400, "the same return cannot be received twice");
      same(await counts(), { ...afterGuest, dress: 9, medium: 4, inventoryPage: [4, 7] }, "the returned dress is on sale again");
      await admin("PATCH", `/api/returns/${request._id}/mark-refunded`, { refundedAmount: 1980 });
      same((await readOrder()).refundedAmount, 1980, "the order knows about the refund");
      const refundedInvoice = await readInvoice(invoice._id);
      same([refundedInvoice.amountPaid, refundedInvoice.amountDue], [3120, 0], "the invoice shows the money kept, and nobody owes the refund");
      const { overview } = await admin<{ overview: { totalRevenue: number; refundedRevenue: number } }>("GET", "/api/analytics/overview");
      same([overview.totalRevenue, overview.refundedRevenue], [3120, 1980], "sales count only the money that stayed");

      // --- 5. A signed-in shopper, another city, and a cancelled order ---
      const { token: shopper } = await must<{ token: string }>("POST", "/api/auth/register", { name: "Bilal Ahmed", email: `verify-trip-${stamp}@example.invalid`, password: `Trip-${stamp}` });
      const secondBag = await must<{ guestToken: string }>("POST", "/api/cart", { product: scarf.id, quantity: 2 });
      await must("POST", "/api/cart/merge", { guestToken: secondBag.guestToken }, shopper);
      const { order: second } = await must<{ order: OrderAnswer }>("POST", "/api/checkout", { ...person, customerName: "Bilal Ahmed", ...basket, city: "Lahore" }, shopper);
      // 2 x 1000 = 2000; 10% off = 200; every other city = 250; 10% tax on 1800 = 180.
      same(moneyOf(second), { subtotal: 2000, discount: 200, deliveryFee: 250, taxTotal: 180, totalAmount: 2230 }, "the bag filled before signing in is ordered with the right total");
      const beforeCancel = await counts();
      same([beforeCancel.scarf, beforeCancel.couponUses], [5, 2], "the second order takes its stock and uses the coupon");
      const { invoice: openInvoice } = await admin<{ invoice: InvoiceAnswer }>("POST", `/api/invoices/order/${second._id}`);
      const setSecond = (status: string) => admin("PATCH", `/api/orders/${second._id}/status`, { status });
      await setSecond("cancelled");
      const afterCancel = await counts();
      same([afterCancel.scarf, afterCancel.inventoryPage[1], afterCancel.couponUses], [7, 7, 1], "cancelling gives the scarves and the coupon back");
      same((await readInvoice(openInvoice._id)).invoiceStatus, "cancelled", "nobody has to pay the invoice of a cancelled order");
      const cancelledInvoice = await send("POST", `/api/invoices/order/${second._id}`, undefined, ownerToken);
      same(cancelledInvoice.status, 400, "a cancelled order gets no new invoice");
      await setSecond("confirmed");
      same(await counts(), beforeCancel, "bringing the order back takes them again");
      await setSecond("cancelled");
      const { summary: invoices } = await admin<{ summary: { totalAmount: number; totalPaid: number; totalDue: number } }>("GET", "/api/invoices/summary");
      same([invoices.totalAmount, invoices.totalPaid, invoices.totalDue], [5100, 3120, 0], "invoice totals leave the cancelled one out");

      // --- 6. Cancelling the first order returns only what is still outside ---
      await admin("PATCH", `${orderPath}/status`, { status: "cancelled" });
      same(await counts(), start, "every piece of stock and the coupon are back where they started");

      // --- 7. A ring with a name on it, and what goes well with it ---
      const engraved = (text: string) => ({ optionId: "own.text", optionLabel: "Engraving", valueId: "x", valueLabel: text });
      const { product: ring } = await admin<{ product: { _id: string; slug: string; goesWith: Array<{ name: string }> } }>("POST", "/api/products", {
        name: "Silver Ring", slug: "silver-ring", category: category.id, price: 3000, stock: 3, sku: `TRIP-RING-${stamp}`,
        goesWith: [scarf.id, scarf.id, "64b0000000000000000000ff", dress.id],
        photoStory: [{ image: "https://example.invalid/ring.jpg", title: "Made by hand", text: "In Lahore." }],
        beforeAfter: { before: "https://example.invalid/1.jpg", after: "https://example.invalid/2.jpg" },
        personalText: { label: "Engraving", hint: "A name", maxLength: 10, isRequired: true }
      });
      same(ring.goesWith.map(({ name }) => name), ["Plain Scarf", "Lawn Dress"], "only products of the shop, each once, stand beside the ring");
      await admin("PATCH", `/api/products/${dress.id}`, { isActive: false });
      const { product: shown } = await must<{ product: { goesWith: Array<{ name: string; price: number }>; photoStory: unknown[]; beforeAfter: unknown; personalText: { label: string } } }>("GET", "/api/products/slug/silver-ring");
      same([shown.goesWith.map(({ name, price }) => [name, price]), shown.photoStory.length, Boolean(shown.beforeAfter), shown.personalText.label], [[["Plain Scarf", 1000]], 1, true, "Engraving"], "shoppers see its parts, without the hidden dress");
      const plain = await send("POST", "/api/cart", { product: ring._id, quantity: 1 });
      same(plain.status, 400, "a ring that needs a name is not sold without one");
      const { guestToken: ringBag } = await must<{ guestToken: string }>("POST", "/api/cart", { product: ring._id, quantity: 2, selectedOptions: [engraved("Ali")] });
      const fourth = await send("POST", "/api/cart", { product: ring._id, quantity: 2, selectedOptions: [engraved("Sana")] }, ringBag);
      same(fourth.status, 400, "two names do not make more rings than there are");
      await must("POST", "/api/cart", { product: ring._id, quantity: 1, selectedOptions: [engraved("Sana")] }, ringBag);
      const { order: ringOrder } = await must<{ order: { items: Array<{ quantity: number; selectedOptions: Array<{ optionLabel: string; valueLabel: string }> }> } }>("POST", "/api/checkout", { ...person, city: "Lahore", paymentMethod: "cash_on_delivery" }, ringBag);
      same(ringOrder.items.map((item) => [item.quantity, ...item.selectedOptions.map((option) => `${option.optionLabel}: ${option.valueLabel}`)]), [[2, "Engraving: Ali"], [1, "Engraving: Sana"]], "the order says which name goes on which ring");
      same((await ProductModel.findById(ring._id).lean())?.stock, 0, "all three rings are sold");

      // --- 8. A gift: wrapping has a price, and the words for the card reach the order ---
      const asGift = { wrap: true, message: " Dear Ammi,\r\nhappy birthday! " };
      const { guestToken: giftBag } = await must<{ guestToken: string }>("POST", "/api/cart", { product: scarf.id, quantity: 1 });
      const buyGift = (expectedTotal: number) => send<{ order: Money & { gift: { isWrapped: boolean; message: string; price: number }; _id: string } }>("POST", "/api/checkout", { ...person, city: "Lahore", paymentMethod: "cash_on_delivery", gift: asGift, expectedTotal }, giftBag);
      // 1000 + 250 delivery + 10% tax on 1000.
      same((await buyGift(1350)).status, 409, "a shop that sends no gifts does not take one");
      await admin("PATCH", "/api/settings", { giftsEnabled: true, giftWrapEnabled: true, giftWrapPrice: 200 });
      const plainTotal = await must<{ totalAmount: number }>("POST", "/api/checkout/summary", { city: "Lahore", paymentMethod: "cash_on_delivery", gift: { wrap: false, message: "Hi" } }, giftBag);
      same(plainTotal.totalAmount, 1350, "a card costs nothing");
      same((await buyGift(1350)).status, 409, "an order whose total leaves the wrapping out is refused");
      const { data: giftAnswer } = await buyGift(1550);
      same([giftAnswer.order.totalAmount, giftAnswer.order.gift], [1550, { isWrapped: true, message: "Dear Ammi,\nhappy birthday!", price: 200 }], "the order has the wrapping, its price and the words for the card");
      const { invoice: giftInvoice } = await admin<{ invoice: InvoiceAnswer }>("POST", `/api/invoices/order/${giftAnswer.order._id}`);
      same(giftInvoice.grandTotal, 1550, "and its invoice has the same total");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .catch((error) => {
    logger.error("verify-shopping-trip failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
