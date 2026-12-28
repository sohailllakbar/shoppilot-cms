/**
 * The courier's day over real HTTP: the first parcel teaches the shop what the courier's links look like, and
 * every later parcel gets its link by itself. Works in two temporary stores, because one shop's couriers are
 * nobody else's business.
 *
 *   pnpm --filter @shoppilot/api run verify courier
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Answer = { couriers: Array<{ name: string; link: string }>; order: { _id: string; status: string; tracking: { courier: string; number: string; url: string } } };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const stores = await StoreModel.create([{ name: "Verify Courier", slug: `verify-courier-${stamp}`, status: "active" }, { name: "Verify Courier Two", slug: `verify-courier-two-${stamp}`, status: "active" }]);

  try {
    const inside = <T>(store: { id: string }, work: () => Promise<T>) => tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, work);
    const open = (store: (typeof stores)[number]) => inside(store, async () => {
      const helper = await UserModel.create({ name: "Sami Staff", email: `verify-courier-${store.id}@example.invalid`, password: `Courier-${stamp}`, role: "store_admin", staffTier: "staff", storeId: store._id });
      const by = { createdBy: helper._id, updatedBy: helper._id };
      const category = await CategoryModel.create({ name: "Dresses", slug: "dresses", ...by });
      const product = await ProductModel.create({ name: "Dress", slug: "dress", category: category._id, price: 1000, stock: 10, sku: `C-${store.id}`, ...by });
      const parcel = () => inside(store, async () => await OrderModel.create({ customerName: "Hina", customerEmail: "", customerPhone: "03001234567", shippingAddress: "House 5, Lahore", items: [{ product: product._id, name: "Dress", price: 1000, quantity: 1, total: 1000 }], subtotal: 1000, totalAmount: 1000, status: "processing", paymentMethod: "cash_on_delivery" }));
      const token = signAuthToken({ userId: helper.id, role: "store_admin", storeId: store.id });
      const send = async (method: string, path: string, body?: unknown) => ((await (await fetch(`${API_BASE_URL}/api/orders${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })).json()) as { data: Answer }).data;
      const ship = async (courier: string, number: string, url = "") => (await send("PATCH", `/${(await parcel()).id}/status`, { status: "shipped", tracking: { courier, number, url } })).order;
      return { send, ship };
    });
    const first = await open(stores[0]!);
    const second = await open(stores[1]!);

    same((await first.send("GET", "/couriers")).couriers, [], "a new shop knows no courier");
    same((await first.ship("Quick Post", "7712345678")).tracking.url, "", "no link is made up for a courier the shop does not know");
    await first.ship("Quick Post", "7712345679", "https://quickpost.example/track?cn=7712345679&lang=en");
    const { status, tracking } = await first.ship("quick post", "7799999999");
    same([status, tracking.url], ["shipped", "https://quickpost.example/track?cn=7799999999&lang=en"], "one pasted link is enough for all later parcels");
    same((await first.ship("Other", "7799999998")).tracking.url, "", "another courier has other links");
    same((await first.send("GET", "/couriers")).couriers, [{ name: "Other", link: "" }, { name: "quick post", link: "https://quickpost.example/track?cn={number}&lang=en" }], "the couriers of the shop, the last one first");

    await first.ship("Quick Post", "7788888888", "https://quickpost.example/new/7788888888");
    same((await first.ship("Quick Post", "7788888889")).tracking.url, "https://quickpost.example/new/7788888889", "a newer link replaces an old one");

    same([(await second.send("GET", "/couriers")).couriers, (await second.ship("Quick Post", "7711111111")).tracking.url], [[], ""], "another shop sees nothing of this");
  } finally {
    for (const store of stores) await removeTestStore(store);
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
