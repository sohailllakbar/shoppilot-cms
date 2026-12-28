/**
 * A parcel nobody took, over real HTTP: the pieces go back on sale unless they are damaged, the shop sees a quiet
 * sign at the next order of the same person, and a part paid in advance is taken off what the courier collects.
 * Every amount is written out by hand. Works in its own temporary store.
 *
 *   pnpm --filter @shoppilot/api run verify came-back
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { InvoiceModel } from "../models/invoice.model.js";
import { OrderModel } from "../models/order.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel, type StaffTier } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Seen = { _id: string; status: string; paymentStatus: string; paidSoFar: number; cameBack?: { reason: string; isSellable: boolean }; cameBackBefore: number };
type Answer = { order: Seen; orders: Seen[]; outstandingValue: number; invoice: { _id: string }; customers: Array<{ key: string; orders: number; cancelled: number; cameBack: number }> };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Came Back", slug: `verify-came-back-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const person = (staffTier: StaffTier) => UserModel.create({ name: staffTier, email: `verify-came-back-${staffTier}-${stamp}@example.invalid`, password: `Back-${stamp}`, role: "store_admin", staffTier, storeId: store._id });
      const [owner, helper] = await Promise.all([person("owner"), person("staff")]);
      const by = { createdBy: owner._id, updatedBy: owner._id };
      const category = await CategoryModel.create({ name: "Dresses", slug: "dresses", ...by });
      const product = await ProductModel.create({ name: "Dress", slug: "dress", category: category._id, price: 1000, stock: 10, sku: `B-${stamp}`, ...by });
      const parcel = async (changes: object = {}) => (await OrderModel.create({ customerName: "Hina", customerEmail: "", customerPhone: "0300 1234567", person: "3001234567", shippingAddress: "House 5, Lahore", items: [{ product: product._id, name: "Dress", price: 1000, quantity: 2, total: 2000 }], subtotal: 2000, deliveryFee: 200, totalAmount: 2200, status: "shipped", paymentMethod: "cash_on_delivery", ...changes })).id as string;
      const send = async (method: string, path: string, body?: unknown, user: { id: string } = owner) => {
        const response = await fetch(`${API_BASE_URL}/api${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${signAuthToken({ userId: user.id, role: "store_admin", storeId: store.id })}` }, body: body ? JSON.stringify(body) : undefined });
        return { status: response.status, data: ((await response.json()) as { data: Answer }).data };
      };
      const stock = async () => (await ProductModel.findById(product._id).lean())!.stock;

      const refused = await parcel();
      const { order } = (await send("PATCH", `/orders/${refused}/came-back`, { reason: "refused" }, helper)).data;
      same([order.status, order.cameBack?.reason, await stock()], ["cancelled", "refused", 12], "a parcel that came back is over, and its two pieces are for sale again");
      same([(await send("PATCH", `/orders/${refused}/came-back`, { reason: "refused" })).status, await stock()], [409, 12], "it cannot come back twice");
      const damaged = await parcel();
      await send("PATCH", `/orders/${damaged}/came-back`, { reason: "nobody", isSellable: false });
      same(await stock(), 12, "damaged pieces are not sold again");
      same((await send("PATCH", `/orders/${await parcel({ status: "processing" })}/came-back`, { reason: "refused" })).status, 409, "what was never sent cannot come back");
      same((await send("PATCH", `/orders/${await parcel({ status: "delivered", paymentStatus: "paid" })}/came-back`, { reason: "refused" })).status, 409, "what is delivered and paid is a return");

      // The same person in other clothes: another way to write the phone, and now with an email.
      const next = await parcel({ status: "pending", customerPhone: "+92 300-1234567", customerEmail: "hina@example.invalid" });
      const stranger = await parcel({ status: "pending", customerPhone: "0321 7654321", person: "3217654321" });
      const pending = (await send("GET", "/orders?status=pending", undefined, helper)).data.orders;
      same(pending.map(({ _id, cameBackBefore }) => [_id, cameBackBefore]), [[stranger, 0], [next, 2]], "the next order says that two parcels came back before, and a stranger's says nothing");
      same((await send("GET", `/orders/${next}`)).data.order.cameBackBefore, 2, "and so does its page");
      same((await send("GET", `/orders/${refused}`)).data.order.cameBackBefore, 0, "an order that is over needs no sign");
      const hina = (await send("GET", "/customers")).data.customers.find(({ key }) => key === "3001234567");
      same([hina?.cancelled, hina?.cameBack], [2, 2], "the customer list counts them");

      // 500 in advance: the courier collects 1700.
      const owed = (await send("GET", "/orders/summary")).data.outstandingValue;
      same((await send("POST", `/orders/${next}/advance`, { amount: 500 }, helper)).status, 403, "a helper writes down no money");
      same((await send("POST", `/orders/${next}/advance`, { amount: 2200 })).status, 400, "all of the money is no advance");
      const advance = (await send("POST", `/orders/${next}/advance`, { amount: 500, paymentReference: "T-1" })).data.order;
      same([advance.paymentStatus, advance.paidSoFar, owed - (await send("GET", "/orders/summary")).data.outstandingValue], ["unpaid", 500, 500], "a part in advance is taken off what can still be collected");
      const { invoice } = (await send("POST", `/invoices/order/${next}`)).data;
      const bill = async () => { const each = (await InvoiceModel.findById(invoice._id).lean())!; return [each.invoiceStatus, each.amountPaid, each.amountDue]; };
      same(await bill(), ["partially_paid", 500, 1700], "the invoice asks for the rest only");
      const paid = (await send("PATCH", `/orders/${next}/mark-paid`, {})).data.order;
      same([paid.paymentStatus, paid.paidSoFar, await bill()], ["paid", 2200, ["paid", 2200, 0]], "the rest makes it paid");
      same((await PaymentTransactionModel.find({ orderId: next }).sort({ createdAt: 1 }).lean()).map(({ amount, paymentMethod }) => [amount, paymentMethod]), [[500, "bank_transfer"], [1700, "cod"]], "both payments are in the books, each with its own amount");

      const undone = (await send("PATCH", `/orders/${next}/undo-payment`)).data.order;
      same([undone.paymentStatus, undone.paidSoFar, await bill()], ["unpaid", 500, ["partially_paid", 500, 1700]], "the rest can be taken back, and the advance stays");
      same((await send("PATCH", `/orders/${next}/undo-payment`)).data.order.paidSoFar, 0, "and then the advance too");

      // Sent once more: the good pieces leave again, and for the damaged ones new pieces do.
      const again = (await send("PATCH", `/orders/${refused}/status`, { status: "confirmed" })).data.order;
      same([again.cameBack ?? null, await stock()], [null, 10], "a parcel can be sent once more");
      await send("PATCH", `/orders/${damaged}/status`, { status: "confirmed" });
      same(await stock(), 8, "with new pieces for the damaged ones");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
