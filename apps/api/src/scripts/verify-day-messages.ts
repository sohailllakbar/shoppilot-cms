/**
 * Messages of the day, over real HTTP: who is on the list and why, one message for one person, never the same twice,
 * the link that lets a buyer say how it is, and nobody who said no. Works in its own temporary store.
 *
 *   pnpm --filter @shoppilot/api run verify day-messages
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";
const day = 24 * 60 * 60 * 1000;

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Message = { order: string; kind: string; customerName: string; rateCode: string; number: number; items: Array<{ product: string; slug: string; name: string }> };
type Answer = {
  messages: Message[];
  folders: { open: number; written: number };
  reviewsBack: number;
  firstName: string;
  items: Array<{ name: string; rating: number }>;
  noMessages: boolean;
  customer: { noMessages: boolean };
  reviews: Array<{ customerName: string; isBuyer: boolean; rating: number }>;
  order: { rateCode: string };
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Day Messages", slug: `verify-day-messages-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Owner", email: `verify-day-messages-${stamp}@example.invalid`, password: `Day-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const token = `Bearer ${signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id })}`;
      const send = async (method: string, path: string, body?: unknown, isShopper = false) => {
        const headers = { "Content-Type": "application/json", ...(isShopper ? { "x-store-slug": store.slug } : { Authorization: token }) };
        const response = await fetch(`${API_BASE_URL}/api${path}`, { method, headers: headers as Record<string, string>, body: body ? JSON.stringify(body) : undefined });
        return { status: response.status, data: ((await response.json()) as { data: Answer }).data };
      };
      const by = { createdBy: owner._id, updatedBy: owner._id };
      const category = await CategoryModel.create({ name: "All", slug: "all", ...by });
      const [shirt, cream] = await Promise.all([
        ProductModel.create({ name: "Shirt", slug: "shirt", category: category._id, price: 1000, stock: 9, sku: `S-${stamp}`, ...by }),
        ProductModel.create({ name: "Cream", slug: "cream", category: category._id, price: 500, stock: 9, sku: `C-${stamp}`, lastsDays: 30, ...by })
      ]);
      type Who = { name: string; phone: string; email?: string };
      const deliver = async ({ name, phone, email = "" }: Who, product: typeof shirt, daysAgo: number, changes: object = {}) => {
        const at = new Date(Date.now() - daysAgo * day);
        const order = await OrderModel.create({ customerName: name, customerEmail: email, customerPhone: phone, shippingAddress: "House 5, Lahore", items: [{ product: product._id, name: product.name, price: product.price, quantity: 1, total: product.price }], subtotal: product.price, totalAmount: product.price, status: "delivered", statusHistory: [{ status: "delivered", at }], paymentMethod: "cash_on_delivery", paymentStatus: "paid", ...changes });
        await OrderModel.collection.updateOne({ _id: order._id }, { $set: { createdAt: at } });
        return order.id as string;
      };
      const list = async (folder = "open") => (await send("GET", `/day-messages?folder=${folder}`)).data;
      const open = async () => (await list()).messages.map(({ customerName, kind }) => [customerName, kind]);

      const ayesha = { name: "Ayesha Noor", phone: "0300 1111111", email: "ayesha@example.invalid" };
      const bilal = { name: "Bilal", phone: "0300 2222222" };
      const sana = { name: "Sana", phone: "0300 3333333", email: "sana@example.invalid" };
      const first = await deliver(ayesha, shirt, 6);
      await deliver({ name: "Too early", phone: "0300 4444444" }, shirt, 2);
      await deliver({ name: "Too late", phone: "0300 5555555" }, shirt, 40);
      await deliver({ name: "Nobody", phone: "" }, shirt, 6);
      await deliver({ name: "On its way", phone: "0300 6666666" }, shirt, 6, { status: "shipped" });
      await deliver({ name: "A test", phone: "0300 7777777" }, shirt, 6, { source: "test" });
      const empty = await deliver(bilal, cream, 26);
      await deliver({ name: "Has a new one", phone: "0300 8888888" }, cream, 26);
      await deliver({ name: "Has a new one", phone: "+92 300 8888888", email: "new@example.invalid" }, cream, 1);
      await deliver(sana, shirt, 90);
      await deliver(sana, shirt, 80);
      const third = await deliver(sana, shirt, 2);
      same((await open()).sort(), [["Ayesha Noor", "review"], ["Bilal", "refill"], ["Sana", "thanks"]], "each person gets the message that fits, and the others are left alone");
      const { messages } = await list();
      same([messages.find(({ order }) => order === third)?.number, messages.find(({ order }) => order === empty)?.items.map(({ slug }) => slug)], [3, ["cream"]], "it knows which order it was, and what runs out");

      // One tap, never twice.
      const taps = await Promise.all([1, 2].map(() => send("POST", `/day-messages/${empty}/written`, { kind: "refill", products: [cream.id] })));
      same(taps.map(({ status }) => status).sort(), [200, 409], "two people of the team cannot both write");
      same((await send("POST", `/day-messages/${empty}/written`, { kind: "refill", products: [shirt.id] })).status, 400, "nor about something that is not in the order");
      await send("POST", `/day-messages/${third}/written`, { kind: "thanks", isSkipped: true });
      same([(await open()).some(([name]) => name === "Bilal" || name === "Sana"), (await list("written")).messages.map(({ customerName }) => customerName)], [false, ["Bilal"]], "both leave the list, and only the one who was written to is remembered");
      await send("POST", `/day-messages/${empty}/written`, { kind: "refill", products: [cream.id], written: false });
      same((await open()).some(([name]) => name === "Bilal"), true, "a message that was not sent can be taken back");

      // The link of a buyer.
      const { rateCode } = messages.find(({ order }) => order === first)!;
      const rate = (code: string, body: object) => send("POST", `/reviews/of-order/${code}`, body, true);
      const opened = (await send("GET", `/reviews/of-order/${rateCode}`, undefined, true)).data;
      same([opened.firstName, opened.items, JSON.stringify(opened).includes("1111111")], ["Ayesha", [{ product: shirt.id, name: "Shirt", slug: "shirt", image: "", rating: 0 }], false], "the link shows what they bought, and no phone");
      same([(await send("GET", `/reviews/of-order/${rateCode.slice(0, -1)}x`, undefined, true)).status, (await rate(rateCode, { product: cream.id, rating: 5 })).status], [404, 400], "another code opens nothing, and another product cannot be rated");
      const stars = await Promise.all([1, 2].map(() => rate(rateCode, { product: shirt.id, rating: 5 })));
      same([stars.map(({ status }) => status).sort(), await ReviewModel.countDocuments({ product: shirt._id })], [[201, 409], 1], "two taps are one review");
      same((await send("GET", `/reviews/product/${shirt.id}`, undefined, true)).data.reviews, [], "it waits until the shop has looked");
      const review = await ReviewModel.findOne({ product: shirt._id }).lean();
      await send("PATCH", `/reviews/${review!._id}/status`, { status: "approved" });
      const [shown] = (await send("GET", `/reviews/product/${shirt.id}`, undefined, true)).data.reviews;
      same([shown?.customerName, shown?.isBuyer, "order" in shown!, "customerEmail" in shown!], ["Ayesha", true, false, false], "then it says that somebody bought it here, and not which order it was");
      const now = await list();
      same([now.messages.some(({ order }) => order === first), now.reviewsBack], [false, 1], "who has answered is not asked again");

      // Nobody who said no.
      const next = await deliver({ ...ayesha, email: "other@example.invalid" }, cream, 26);
      same((await open()).filter(([name]) => name === "Ayesha Noor"), [["Ayesha Noor", "refill"]], "a later parcel has its own message");
      same((await send("POST", `/reviews/of-order/${rateCode}/no-messages`, {}, true)).status, 200, "they can say no by themselves");
      same([(await open()).some(([name]) => name === "Ayesha Noor"), (await send("GET", `/reviews/of-order/${rateCode}`, undefined, true)).data.noMessages], [false, true], "and hear nothing any more, also with another email on the same phone");
      same((await send("GET", "/customers/email/other%40example.invalid")).data.customer.noMessages, true, "the owner sees it on their page");
      await send("PATCH", "/customers/email/other%40example.invalid", { noMessages: false });
      same((await open()).some(([name]) => name === "Ayesha Noor"), true, "and can allow it again when they ask for it");
      await send("POST", `/day-messages/${next}/no-messages`);
      same((await open()).some(([name]) => name === "Ayesha Noor"), false, "or write it down for them");

      const rules = { review: false, reviewAfterDays: 5, refill: false, refillBeforeDays: 5, thanks: false, thanksAfterOrders: 3 };
      await send("PATCH", "/settings", { dayMessages: rules });
      same((await list()).folders.open, 0, "a shop that wants none has none");
      const mine = (await send("POST", "/orders/track", { orderNumber: `ORD-${third.slice(-6)}`, phone: sana.phone }, true)).data.order;
      same((await send("GET", `/reviews/of-order/${mine.rateCode}`, undefined, true)).data.firstName, "Sana", "the page of a delivered order leads to the same place");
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
