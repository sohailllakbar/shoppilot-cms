/**
 * "I have paid", over real HTTP: a shopper writes the number of a transfer, it waits until the shop has looked, and
 * only then is the order paid. Two taps are one payment, a number used twice is shown, and a part in advance works
 * the same way. Works in its own temporary store.
 *
 *   pnpm --filter @shoppilot/api run verify says-paid
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { OrderModel } from "../models/order.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Says = { amount: number; reference: string; payTo: string; state: string } | null;
type Answer = {
  settings: { payTo: unknown[]; payNote: string; bankTransferDetails: string };
  order: { paymentStatus: string; paidSoFar: number; askedInAdvance: number; saysPaid?: Says };
  payments: Array<{ _id: string }>;
  paymentsToCheck: number;
  folders: { check: number };
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Says Paid", slug: `verify-says-paid-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Owner", email: `verify-says-paid-${stamp}@example.invalid`, password: `Paid-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const token = `Bearer ${signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id })}`;
      const send = async (method: string, path: string, body?: unknown, isShopper = false) => {
        const headers = { "Content-Type": "application/json", ...(isShopper ? { "x-store-slug": store.slug } : { Authorization: token }) };
        const response = await fetch(`${API_BASE_URL}/api${path}`, { method, headers: headers as Record<string, string>, body: body ? JSON.stringify(body) : undefined });
        return { status: response.status, data: ((await response.json()) as { data: Answer }).data };
      };
      const phone = "0300 1234567";
      const order = async (changes: object = {}) => (await OrderModel.create({ customerName: "Hina", customerEmail: "", customerPhone: phone, shippingAddress: "House 5, Lahore", items: [{ product: store._id, name: "Dress", price: 2000, quantity: 1, total: 2000 }], subtotal: 2000, deliveryFee: 200, totalAmount: 2200, status: "pending", paymentMethod: "bank_transfer", ...changes })).id as string;
      const numberOf = (id: string) => `ORD-${id.slice(-6).toUpperCase()}`;
      const say = (id: string, body: object) => send("POST", "/orders/track/paid", { orderNumber: numberOf(id), phone, ...body }, true);
      const track = async (id: string) => (await send("POST", "/orders/track", { orderNumber: numberOf(id), phone }, true)).data.order;
      const booked = async (id: string) => (await PaymentTransactionModel.find({ orderId: id }).sort({ createdAt: 1 }).lean()).map(({ amount, paymentMethod, paymentProvider, paymentStatus, paymentReference }) => [amount, paymentMethod, paymentProvider, paymentStatus, paymentReference]);

      const payTo = [{ kind: "bank", name: "My Bank", title: "Demo", number: "PK00 0001" }, { kind: "wallet", name: "Easypaisa", title: "Demo", number: "0300 0000001" }];
      const { settings } = (await send("PATCH", "/settings", { bankTransferEnabled: true, payTo, payNote: "Thank you" })).data;
      same(settings.bankTransferDetails, "My Bank\nDemo\nPK00 0001\n\nEasypaisa\nDemo\n0300 0000001\n\nThank you", "the accounts are kept in plain words too, for emails and messages");

      const first = await order();
      same((await send("POST", "/orders/track/paid", { orderNumber: numberOf(first), phone: "0300 7654321", reference: "FT-1001", amount: 2200 }, true)).status, 404, "nobody can say it for an order they do not know");
      const taps = await Promise.all([1, 2].map(() => say(first, { reference: "FT-1001", amount: 2200, payTo: "0300 0000001" })));
      same([taps.map(({ status }) => status), await booked(first)], [[201, 201], [[2200, "wallet", "easypaisa", "pending", "FT-1001"]]], "two taps at the same moment are one payment, on the right wallet");
      same((await track(first)).paymentStatus, "unpaid", "a word alone does not make an order paid");
      await say(first, { reference: "FT-1002", amount: 2200, payTo: "PK00 0001" });
      const seen = (await track(first)).saysPaid;
      same([seen?.reference, seen?.payTo, seen?.state, await booked(first)], ["FT-1002", "My Bank", "waiting", [[2200, "bank_transfer", "bank", "pending", "FT-1002"]]], "a wrong number can be corrected");
      same([(await send("GET", "/orders/summary")).data.paymentsToCheck, (await send("GET", "/payments")).data.folders.check], [1, 1], "the dashboard and the payments count it");

      const paymentOf = async (id: string) => (await send("GET", `/payments/order/${id}`)).data.payments[0]!._id;
      await send("PATCH", `/payments/${await paymentOf(first)}/mark-failed`, { failureReason: "Not in the account" });
      const refused = await track(first);
      same([refused.paymentStatus, refused.saysPaid?.state], ["failed", "notFound"], "money that is not there is said to the customer");
      await say(first, { reference: "FT-1003", amount: 2200 });
      same([(await track(first)).paymentStatus, (await track(first)).saysPaid?.state], ["unpaid", "waiting"], "and they can write again");
      await send("PATCH", `/payments/${await paymentOf(first)}/mark-paid`, {});
      const paid = await track(first);
      same([paid.paymentStatus, paid.paidSoFar, paid.saysPaid ?? null], ["paid", 2200, null], "when the money is here, the order is paid");
      same((await say(first, { reference: "FT-1004", amount: 2200 })).status, 409, "a paid order waits for no money");

      // The same transfer for another order.
      const second = await order();
      await say(second, { reference: "ft 1003", amount: 2200 });
      same((await PaymentTransactionModel.findOne({ orderId: second }).lean())?.metadata?.usedFor, numberOf(first), "a number that paid another order is shown to the shop");
      await send("PATCH", `/orders/${second}/mark-paid`, { paymentReference: "" });
      same([(await track(second)).paymentStatus, (await booked(second)).map(([amount, , , status, reference]) => [amount, status, reference])], ["paid", [[2200, "cancelled", "ft 1003"], [2200, "paid", "ft 1003"]]], "written down on the order page, it is still one payment");

      // Cash on delivery, with a part in advance.
      const third = await order({ paymentMethod: "cash_on_delivery" });
      same((await send("PATCH", `/orders/${third}/ask-advance`, { amount: 2200 })).status, 400, "all of the money is no advance");
      await send("PATCH", `/orders/${third}/ask-advance`, { amount: 500 });
      same((await track(third)).askedInAdvance, 500, "the page of the order says what to send in advance");
      await say(third, { reference: "FT-2001", amount: 500 });
      same((await send("POST", `/orders/${third}/advance`, { amount: 500 })).status, 409, "the same money cannot be written down twice");
      await send("PATCH", `/payments/${await paymentOf(third)}/mark-paid`, {});
      const part = await track(third);
      same([part.paymentStatus, part.paidSoFar, part.saysPaid ?? null], ["unpaid", 500, null], "a part in advance is here, and the rest is for the courier");
      same((await send("PATCH", `/orders/${third}/undo-payment`)).data.order.paidSoFar, 0, "a wrong tap can be taken back");

      await send("PATCH", "/settings", { bankTransferDetails: "Only words" });
      const after = (await SettingsModel.findOne({}).lean())!;
      same([after.payTo.length, after.bankTransferDetails], [0, "Only words"], "words alone still work");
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
