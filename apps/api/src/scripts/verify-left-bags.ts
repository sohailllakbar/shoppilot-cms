/**
 * Bags that were left behind, over real HTTP: who is in the list and who is not, one message for each
 * bag, the link that opens the bag again, the order that came back, and the number that is forgotten.
 * Works in its own temporary store and removes it afterwards.
 *
 *   pnpm --filter @shoppilot/api run verify left-bags
 */
import { Types } from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CartModel } from "../models/cart.model.js";
import { CategoryModel } from "../models/category.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { readGuestToken, signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";
const hour = 60 * 60 * 1000;

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type List = { isEnabled: boolean; folders: { open: number; written: number }; broughtBack: { orders: number; total: number }; bags: Array<{ _id: string; customerName: string; customerPhone: string; code: string; total: number; remindedAt: string | null; items: Array<{ name: string; quantity: number }> }> };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Left Bags", slug: `verify-left-bags-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Owner", email: `verify-left-bags-${stamp}@example.invalid`, password: `Bags-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const by = { createdBy: owner._id, updatedBy: owner._id };
      const category = await CategoryModel.create({ name: "Scarves", slug: "scarves", ...by });
      const scarf = await ProductModel.create({ name: "Scarf", slug: "scarf", category: category._id, price: 1000, stock: 50, sku: `LB-${stamp}`, ...by });
      const ownerToken = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
      const send = async <T>(method: string, path: string, body?: unknown, token?: string) => {
        const response = await fetch(`${API_BASE_URL}${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
        const answer = (await response.json()) as { message?: string; data?: T };
        return { status: response.status, message: answer.message ?? "", data: answer.data as T, text: JSON.stringify(answer) };
      };
      const must = async <T>(method: string, path: string, body?: unknown, token?: string) => {
        const answer = await send<T>(method, path, body, token);
        if (answer.status >= 400) throw new Error(`FAILED: ${method} ${path} answered ${answer.status}: ${answer.message}`);
        return answer.data;
      };
      const list = (folder = "open") => must<List>("GET", `/api/left-bags?folder=${folder}`, undefined, ownerToken);
      const startBag = async (quantity = 1) => (await must<{ guestToken: string }>("POST", "/api/cart", { product: scarf.id, quantity })).guestToken;
      const leave = (token: string, customerName: string, customerPhone: string) => must<{ saved: boolean }>("POST", "/api/cart/contact", { customerName, customerPhone }, token);
      const bagOf = (token: string) => ({ user: new Types.ObjectId(readGuestToken(token)!.guestId) });
      const letTimePass = (token: string, hours: number, fields: object = {}) => CartModel.collection.updateOne(bagOf(token), { $set: { updatedAt: new Date(Date.now() - hours * hour), ...fields } });

      const sana = await startBag(2);
      same(await leave(sana, "Sana Khan", "0300 7654321"), { saved: false }, "a shop that does not use this keeps no number");
      await must("PATCH", "/api/settings", { bagRemindersEnabled: true }, ownerToken);
      same(await leave(sana, "Sana Khan", "0300 7654321"), { saved: true }, "after the owner switched it on, the number stays with the bag");
      const short = await send("POST", "/api/cart/contact", { customerPhone: "0300" }, sana);
      same(short.status, 400, "half a number is not kept");
      const own = await send("GET", "/api/cart", undefined, sana);
      same([own.text.includes("7654321"), own.text.includes("remindedAt")], [false, false], "the bag itself never tells the number");
      same((await list()).folders, { open: 0, written: 0 }, "nobody is in the list in the first hour");

      await letTimePass(sana, 2);
      const { bags, folders } = await list();
      const [bag] = bags;
      same([folders, bag?.customerName, bag?.total, bag?.items.map(({ name, quantity }) => [name, quantity])], [{ open: 1, written: 0 }, "Sana Khan", 2000, [["Scarf", 2]]], "then the owner sees who left what");
      const opened = await must<{ guestToken: string }>("POST", "/api/cart/open", { code: bag!.code });
      same(readGuestToken(opened.guestToken)?.guestId, readGuestToken(sana)?.guestId, "the link in the message opens the same bag");
      same((await send("POST", "/api/cart/open", { code: `${bag!.code.slice(0, -1)}!` })).status, 404, "another code opens nothing");

      await must("POST", `/api/left-bags/${bag!._id}/written`, {}, ownerToken);
      const second = await send("POST", `/api/left-bags/${bag!._id}/written`, {}, ownerToken);
      same([second.status, (await list()).folders], [409, { open: 0, written: 1 }], "nobody writes twice about one bag");
      await must("POST", `/api/left-bags/${bag!._id}/written`, { written: false }, ownerToken);
      same((await list()).folders, { open: 1, written: 0 }, "a message that was not sent can be taken back");
      await must("POST", `/api/left-bags/${bag!._id}/written`, {}, ownerToken);

      const person = { customerName: "Sana Khan", customerEmail: "sana@example.invalid", customerPhone: "0300 7654321", shippingAddress: "House 1", city: "Lahore", paymentMethod: "cash_on_delivery" };
      const { order } = await must<{ order: { totalAmount: number } }>("POST", "/api/checkout", person, opened.guestToken);
      const after = await list("written");
      same([after.folders, after.broughtBack], [{ open: 0, written: 0 }, { orders: 1, total: order.totalAmount }], "her order leaves the list and counts as brought back");

      const [other, silent, old] = [await startBag(), await startBag(), await startBag()];
      await leave(other, "Sana again", "+92 300 7654321");
      await leave(silent, "Ali", "0301 1111111");
      await leave(old, "Zoya", "0302 2222222");
      await Promise.all([letTimePass(other, 2, { "contact.at": new Date(Date.now() - 24 * hour) }), letTimePass(silent, 2), letTimePass(old, 31 * 24, { "contact.at": new Date(Date.now() - 31 * 24 * hour) })]);
      same((await list()).bags.map(({ customerName }) => customerName), ["Ali"], "not somebody who ordered meanwhile, and nobody after 30 days");
      const forgotten = await CartModel.findOne(bagOf(old)).select("+contact").lean();
      same([forgotten?.items.length, forgotten?.contact ?? null], [1, null], "after 30 days the bag is still there, but the number is gone");

      const [ali] = (await list()).bags;
      await must("DELETE", `/api/left-bags/${ali!._id}`, undefined, ownerToken);
      same([(await list()).folders.open, (await must<{ cart: { totalItems: number } }>("GET", "/api/cart", undefined, silent)).cart.totalItems], [0, 1], "somebody who wants no message leaves the list and keeps the bag");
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
