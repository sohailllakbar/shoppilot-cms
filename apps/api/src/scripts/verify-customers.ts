/**
 * Checks the customer list: people who buy without an account are in it, two orders of one person are
 * one line, money counts only when it was delivered and kept, and a phone number is found however it
 * was written.
 *
 *   pnpm --filter @shoppilot/api run verify customers
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { OrderModel } from "../models/order.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { getCustomerByEmail, listCustomers, updateCustomer } from "../services/customer.service.js";
import { listCustomersSchema } from "../validations/customer.validation.js";
import { removeTestStore } from "./removeTestStore.js";

const check = (isRight: boolean, message: string) => {
  if (!isRight) throw new Error(`FAILED: ${message}`);
  console.log(`PASSED: ${message}`);
};
const list = (query: Record<string, string> = {}) => listCustomers(listCustomersSchema.parse({ query }).query);
const names = async (query?: Record<string, string>) => (await list(query)).customers.map(({ name }) => name).join();
const isRefused = (task: Promise<unknown>) => task.then(() => false, () => true);

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const [store, other] = await Promise.all(["a", "b"].map((letter) => StoreModel.create({ name: `Verify Customers ${letter}`, slug: `verify-customers-${letter}-${stamp}`, status: "active" })));
  const inside = <Result>(shop: typeof store, task: () => Promise<Result>) => tenantContextStorage.run({ storeId: shop!.id, role: null, userId: null, isPlatformAdmin: false }, task);
  const order = (name: string, customerPhone: string, daysAgo: number, totalAmount: number, more: object = {}) =>
    OrderModel.create({
      customerName: name,
      customerEmail: `${name.split(" ")[0]!.toLowerCase()}@example.invalid`,
      customerPhone,
      shippingAddress: "House 1, Street 1, Lahore",
      items: [{ product: store!._id, name: "Lamp", price: totalAmount, quantity: 1, total: totalAmount }],
      subtotal: totalAmount,
      totalAmount,
      status: "delivered",
      paymentMethod: "cash_on_delivery",
      createdAt: new Date(stamp - daysAgo * 86_400_000),
      ...more
    });

  try {
    await inside(other, async () => {
      check((await list()).counts.all === 0, "an empty shop has an empty list, and no error");
      await UserModel.create({ name: "Stranger", email: "stranger@example.invalid", password: `Verify-${stamp}`, role: "customer", storeId: other!._id });
    });
    await inside(store, async () => {
      const owner = await UserModel.create({ name: "Owner", email: `verify-customers-${stamp}@example.invalid`, password: `Verify-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store!._id });
      await Promise.all([
        order("Hira Old", "0300 1111111", 40, 1000),
        order("Hira Malik", "0300-1234567", 10, 2000, { paymentStatus: "paid", refundedAmount: 500 }),
        order("Hira Malik", "0300-1234567", 1, 700, { status: "shipped" }),
        order("Bilal Khan", "+92 321 7654321", 5, 9000, { status: "cancelled" }),
        order("Tester", "0300 0000000", 1, 99_000, { source: "test" }),
        UserModel.create({ name: "Hira With Account", email: "hira@example.invalid", password: `Verify-${stamp}`, role: "customer", storeId: store!._id }),
        UserModel.create({ name: "Zara Looks Only", email: "zara@example.invalid", password: `Verify-${stamp}`, role: "customer", storeId: store!._id })
      ]);

      const all = await list({ sort: "name" });
      check(all.customers.map(({ name }) => name).join() === "Bilal Khan,Hira Malik,Zara Looks Only", "people without an account are there, each person once, and nobody of another shop or from a test");
      const hira = all.customers[1]!;
      check(hira.hasAccount && hira.phone === "0300-1234567" && hira.orders === 3 && hira.open === 1, "the newest name and phone count, and the account belongs to the same line");
      check(hira.spent === 2500, "money counts when it was delivered, without what was given back");
      check(all.customers[0]!.orders === 0 && all.customers[0]!.cancelled === 1, "a cancelled order is not a bought one, but it is shown");
      check(all.counts.all === 3 && all.counts.again === 1 && all.counts.none === 2, "it counts who came back, and who has not bought");
      check((await names({ show: "again" })) === "Hira Malik" && (await names({ sort: "spent", limit: "1" })) === "Hira Malik", "the best customers can be shown first");
      check((await list({ limit: "2", page: "2" })).customers.length === 1 && (await list({ limit: "2" })).pagination.totalPages === 2, "a long list has pages");
      check((await names({ search: "+92 300 1234567" })) === "Hira Malik" && (await names({ search: "03217654321" })) === "Bilal Khan" && (await names({ search: "(" })) === "", "a phone number is found however it was written, and a strange sign breaks nothing");

      const saved = await updateCustomer("BILAL@example.invalid", { tags: ["wholesale"], notes: "Sends parcels back", phone: "0333 9999999" }, owner.id);
      check(saved.customer.notes === "Sends parcels back" && saved.customer.phone === "0333 9999999" && saved.orders.length === 1, "somebody without an account can have notes, tags and a new phone number");
      check((await names({ search: "WHOLESALE" })) === "Bilal Khan" && (await names({ search: "0333-9999999" })) === "Bilal Khan", "and is found by them");
      check(await isRefused(updateCustomer("bilal@example.invalid", { isBlocked: true }, owner.id)), "without an account there is no sign-in to block");
      const blocked = await updateCustomer("hira@example.invalid", { isBlocked: true }, owner.id);
      check(blocked.customer.isBlocked && (await UserModel.findOne({ email: "hira@example.invalid" }))!.isActive === false, "an account can be blocked");
      check((await Promise.all([getCustomerByEmail("stranger@example.invalid"), updateCustomer("stranger@example.invalid", { notes: "x" }, owner.id), getCustomerByEmail("nobody@example.invalid")].map(isRefused))).every(Boolean), "people of another shop, and people nobody knows, are not found");
    });
  } finally {
    await Promise.all([removeTestStore(store!), removeTestStore(other!)]);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
