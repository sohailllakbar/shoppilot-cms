/**
 * Checks that several orders can be marked as paid at the same moment, as when a courier brings the
 * cash of many parcels: each payment and each invoice gets a number of its own, and none is lost.
 *
 *   pnpm --filter @shoppilot/api run verify paid-together
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { InvoiceModel } from "../models/invoice.model.js";
import { OrderModel } from "../models/order.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { createInvoiceForOrder } from "../services/invoice.service.js";
import { markOrderAsPaid } from "../services/payment.service.js";
import { removeTestStore } from "./removeTestStore.js";

const check = (isRight: boolean, message: string) => {
  if (!isRight) throw new Error(`FAILED: ${message}`);
  console.log(`PASSED: ${message}`);
};
const count = 6;

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Paid", slug: `verify-paid-together-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      // The unique numbers are kept by the database, so its indexes must be there before the race starts.
      await Promise.all([PaymentTransactionModel.init(), InvoiceModel.init()]);
      const user = await UserModel.create({ name: "Sana", email: `verify-paid-${stamp}@example.invalid`, password: `Verify-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const orders = await Promise.all(Array.from({ length: count }, (_, index) => OrderModel.create({
        customerName: `Buyer ${index + 1}`,
        customerEmail: `buyer-${index + 1}-${stamp}@example.invalid`,
        customerPhone: "0300 0000000",
        shippingAddress: "House 1, Street 1, Lahore",
        items: [{ product: store._id, name: "Lamp", slug: "lamp", price: 100, quantity: 1, subtotal: 100 }],
        subtotal: 100,
        totalAmount: 100 + index,
        status: "delivered",
        paymentMethod: "cash_on_delivery"
      })));

      const invoices = await Promise.all(orders.map((order) => createInvoiceForOrder(order.id, user.id)));
      check(new Set(invoices.map(({ invoice }) => invoice.invoiceNumber)).size === count, "invoices made at the same moment each get their own number");

      const paid = await Promise.all(orders.map((order) => markOrderAsPaid(order.id, { paymentReference: "" }, user.id)));
      check(paid.every((order) => order?.paymentStatus === "paid"), "orders marked as paid at the same moment are all paid");
      const payments = await PaymentTransactionModel.find().sort({ transactionNumber: 1 }).lean();
      const numbers = payments.map(({ transactionNumber }) => Number(transactionNumber.slice(-6)));
      check(numbers.join() === Array.from({ length: count }, (_, index) => index + 1).join(), "each has a payment with its own number, and no number is left out");
      check(payments.reduce((sum, { amount }) => sum + amount, 0) === orders.reduce((sum, { totalAmount }) => sum + totalAmount, 0), "the payments add up to what the orders cost");

      const twice = await Promise.allSettled([markOrderAsPaid(orders[0]!.id, { paymentReference: "" }, user.id), markOrderAsPaid(orders[0]!.id, { paymentReference: "" }, user.id)]);
      check(twice.every(({ status }) => status === "rejected") && (await PaymentTransactionModel.countDocuments()) === count, "an order that is paid cannot be paid again");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
