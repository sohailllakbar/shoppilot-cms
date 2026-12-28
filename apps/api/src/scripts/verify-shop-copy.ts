/**
 * A copy of a whole shop, over real HTTP: made, opened beside the old one, compared record by record, opened again
 * after the old one was deleted, and opened for another client. Works in its own temporary stores.
 *
 *   pnpm --filter @shoppilot/api run verify shop-copy
 */
import { gunzipSync, gzipSync } from "node:zlib";
import mongoose from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { env } from "../config/env.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { AuditLogModel } from "../models/auditLog.model.js";
import { AnnouncementItemModel } from "../models/announcementBar.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { NotificationModel } from "../models/notification.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { openShop } from "../services/openShop.service.js";
import { eraseStore } from "../services/store.service.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import { signAuthToken } from "../utils/jwt.js";
import { hashSpareCode, lockSecret, newSecret } from "../utils/second-step.js";
import { moveIds, readLine, writeLine, type CopyHead, type Raw } from "../utils/shop-copy.js";
import { openShopSchema } from "../validators/store.validation.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";
const everywhere = { skipTenantScope: true };

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Opened = { store: { _id: string; status: string }; counts: Record<string, number>; leftOut: string[]; withoutPassword: number };
type Record_ = [modelName: string, record: Raw];

const read = (file: Buffer) => {
  const [head, ...rest] = gunzipSync(file).toString("utf8").trim().split("\n").map(readLine);
  return { head: head as CopyHead, records: rest.slice(0, -1) as Record_[], end: rest.at(-1) as { end: boolean; records: number } };
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const mail = (name: string) => `verify-copy-${name}-${stamp}@example.invalid`;
  const password = `Copy-${stamp}`;
  const made: mongoose.Types.ObjectId[] = [];
  const platform = await UserModel.create({ name: "Verify Platform", email: mail("platform"), password, role: "platform_admin" });
  const actor = { userId: platform.id };
  const token = signAuthToken({ userId: platform.id, role: "platform_admin", storeId: null });

  const download = async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/api/stores/${id}/copy`, { headers: { Authorization: `Bearer ${token}` } });
    return { status: response.status, file: Buffer.from(await response.arrayBuffer()) };
  };
  const open = async (file: Buffer, slug: string, name = "Verify Copy", withLife = true) => {
    const response = await fetch(`${API_BASE_URL}/api/stores/copies?${new URLSearchParams({ name, slug, withLife: String(withLife) })}`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/gzip" }, body: new Uint8Array(file) });
    const { data, message } = (await response.json()) as { data: Opened; message: string };
    if (data?.store) made.push(new mongoose.Types.ObjectId(data.store._id));
    return { status: response.status, data, message };
  };
  const signIn = async (email: string, slug = "") => {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json", "x-forwarded-for": `10.2.0.${made.length}`, ...(slug ? { "x-store-slug": slug } : {}) }, body: JSON.stringify({ email, password }) });
    const { data } = (await response.json()) as { data?: { token?: string; needsCode?: boolean } };
    return data?.token ? "in" : data?.needsCode ? "asks for the code" : response.status;
  };

  try {
    // --- A shop with a life ---
    const { body } = openShopSchema.parse({ body: { name: "Verify Copy", slug: `verify-copy-${stamp}`, type: "jewellery", look: "fine", primaryColor: "#112233", secondaryColor: "#aabbcc", country: "Pakistan", phone: "0300 1234567", owner: { name: "Verify Owner", email: mail("owner") } } });
    await openShop(body, actor);
    const store = (await StoreModel.findOne({ slug: body.slug }))!;
    made.push(store._id);
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = (await UserModel.findOne({ role: "store_admin" }))!;
      Object.assign(owner, { password, secondStepSince: new Date(), secondStep: { secret: lockSecret(newSecret(), env.jwtSecret), lastStep: 1, wrong: 0, codes: [hashSpareCode("abcd-abcd-abcd")] } });
      await owner.save();
      const shopper = await UserModel.create({ name: "Verify Shopper", email: mail("shopper"), password, role: "customer", storeId: store._id });
      await SettingsModel.updateOne({}, { $set: { bankTransferEnabled: true, bankTransferDetails: "Verify Bank, 123", payTo: [{ kind: "bank", name: "Verify Bank", title: "Old owner", number: "123" }], logoPublicId: `shoppilot/stores/${store.id}/uploads/logo`, socialLinks: { whatsapp: "03001234567" } } });
      await AnnouncementItemModel.create({ text: "Verify message", isActive: true, createdBy: owner._id, updatedBy: owner._id });
      await CouponModel.create({ code: "VERIFY", title: "Verify", discountType: "percentage", discountValue: 10, usedCount: 7, startDate: new Date(), endDate: new Date(Date.now() + 86_400_000) });
      const [product] = await ProductModel.find().limit(1);
      const orders = await OrderModel.insertMany(
        Array.from({ length: 620 }, (_, index) => ({ storeId: store._id, customer: index % 2 ? shopper._id : null, customerName: `Shopper ${index} نور`, customerEmail: mail("shopper"), customerPhone: "03001234567", shippingAddress: "Verify Street 1", items: [{ product: product!._id, name: product!.name, price: 1999.5, quantity: 1, total: 1999.5 }], subtotal: 1999.5, totalAmount: 1999.5, paymentMethod: "cash_on_delivery", source: "storefront" }))
      );
      await ReviewModel.create({ product: product!._id, order: orders[0]!._id, customerName: "Verify Shopper", customerEmail: mail("shopper"), rating: 5, title: "Good", comment: "Verify review", status: "approved" });
      await NotificationModel.create({ title: "Verify", message: `About ${orders[0]!.id}`, type: "info", category: "order", recipientType: "all_admins", actionUrl: `/orders/${orders[0]!.id}`, metadata: { orderId: orders[0]!.id } });
    });

    // --- The file ---
    const first = await download(store.id);
    same(first.status, 200, "the platform owner gets a file");
    const old = read(first.file);
    same([old.end.end, old.end.records === old.records.length, old.head.counts.Order], [true, true, 620], "it says what is in it, and is complete");
    const text = gunzipSync(first.file).toString("utf8");
    same([text.includes("$2a$") || text.includes("$2b$"), text.includes("secondStep")], [false, false], "nobody can read passwords in it");
    const kinds = new Set(old.records.map(([modelName]) => modelName));
    same([kinds.has("AdminSession"), kinds.has("Order"), kinds.has("AnnouncementItem"), kinds.has("Product")], [false, true, true, true], "devices stay out, everything else is in");

    // --- Opened beside the old shop ---
    const copySlug = `verify-copy-two-${stamp}`;
    const beside = await open(first.file, copySlug);
    same([beside.status, beside.data.store.status, beside.data.counts.Order, beside.data.leftOut], [201, "active", 620, [mail("owner")]], "the copy opens beside the old shop, without people who sign in to the old one");
    same(beside.data.withoutPassword, 0, "on the same server all passwords stay");
    // Read before anybody signs in: that alone changes when a person was last touched.
    const second = read((await download(beside.data.store._id)).file);
    same([await signIn(mail("shopper"), copySlug), await signIn(mail("shopper"), store.slug)], ["in", "in"], "a customer signs in to both");

    // The new ids differ only in the marks: which one became which, the shared rest of each id tells.
    const rest = (id: unknown) => String(id).slice(0, 8) + String(id).slice(18);
    const idOf = (records: Record_[]) => new Map(records.map(([modelName, record]) => [modelName + rest(record._id), String(record._id).slice(8, 18)]));
    const newIds = idOf(second.records);
    const marks = new Map([[String(old.head.store._id).slice(8, 18), String(second.head.store._id).slice(8, 18)], ...[...idOf(old.records)].filter(([key]) => newIds.has(key)).map(([key, mark]) => [mark, newIds.get(key)!] as [string, string])]);
    const plain = (records: Record_[]) => records.filter(([modelName, record]) => modelName !== "User" || record.role === "customer").map(([modelName, { locked: _locked, lastLoginAt: _seen, ...record }]) => writeLine([modelName, record])).sort();
    const expected = plain(old.records.map(([modelName, record]) => [modelName, moveIds(record, marks) as Raw]));
    const actual = plain(second.records);
    same(actual.length, expected.length, "both have the same number of records");
    same(actual.filter((line, index) => line !== expected[index]).slice(0, 2), [], "every record is the same, with only its ids new");
    const oldIds = new Set(old.records.map(([, record]) => String(record._id)));
    same(second.records.filter(([, record]) => oldIds.has(String(record._id))).length, 0, "no record is shared by both shops");
    await tenantContextStorage.run({ storeId: beside.data.store._id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const notice = (await NotificationModel.findOne({ title: "Verify" }).lean()) as unknown as { actionUrl: string; metadata: { orderId: string } };
      const order = await OrderModel.findById(notice.metadata.orderId).lean();
      same([Boolean(order), notice.actionUrl === `/orders/${String(order!._id)}`], [true, true], "a link in a notice leads to the order of the copy");
      same(Boolean(await ProductModel.exists({ _id: order!.items[0]!.product })), true, "an order knows its product in the copy");
      same((await SettingsModel.findOne().lean())!.logoPublicId, `shoppilot/stores/${store.id}/uploads/logo`, "photos stay where they are");
    });

    // --- For another client ---
    const clean = await open(first.file, `verify-copy-clean-${stamp}`, "Another Client", false);
    same([clean.status, clean.data.counts.Order ?? 0, clean.data.counts.User ?? 0, clean.data.counts.Product! > 0], [201, 0, 0, true], "the shop alone opens without orders and people");
    await tenantContextStorage.run({ storeId: clean.data.store._id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const settings = (await SettingsModel.findOne().lean())!;
      same([settings.storeName, settings.payTo.length, settings.bankTransferDetails, settings.bankTransferEnabled, settings.storePhone, settings.socialLinks?.whatsapp, settings.logoPublicId], ["Another Client", 0, "", false, "", "", ""], "nothing leads to the old owner, least of all the bank account");
      same((await CouponModel.findOne({ code: "VERIFY" }).lean())!.usedCount, 0, "coupons start again");
    });

    // --- After a disaster ---
    await eraseStore(store, actor);
    const leftBehind = await Promise.all(tenantScopedModels.map(async (model) => [model.modelName, await model.countDocuments({ storeId: store._id }).setOptions(everywhere)]));
    same(leftBehind.filter(([, count]) => count), [], "a deleted shop leaves nothing behind");
    const rescued = await open(first.file, store.slug);
    same([rescued.status, rescued.data.leftOut, rescued.data.counts.Order], [201, [], 620], "a deleted shop comes back at the same address");
    same(await signIn(mail("owner")), "asks for the code", "its owner signs in as before, with the second step");
    same(Boolean((await StoreModel.findById(rescued.data.store._id).lean())!.owner) === Boolean(old.head.store.owner), true, "and is the owner again");

    // --- What must not work ---
    // Only what is mine: other checks open shops on the same database in the meantime.
    const mine = async () => [
      await StoreModel.countDocuments({ slug: new RegExp(`^verify-copy-.*${stamp}$`) }),
      await UserModel.countDocuments({ email: mail("shopper") }).setOptions(everywhere),
      await OrderModel.countDocuments({ customerEmail: mail("shopper") }).setOptions(everywhere)
    ];
    const before = await mine();
    const lines = gunzipSync(first.file).toString("utf8").trim().split("\n");
    const pack = (all: string[]) => gzipSync(all.join("\n"));
    const king = lines.map((line) => (line.startsWith('["User"') ? line.replace(/"role":"[a-z_]+"/, '"role":"platform_admin"') : line));
    const refused = [
      await open(first.file, store.slug),
      await open(Buffer.from("no copy at all"), `verify-copy-x1-${stamp}`),
      await open(first.file.subarray(0, first.file.length - 2000), `verify-copy-x2-${stamp}`),
      await open(pack(lines.slice(0, -1)), `verify-copy-x3-${stamp}`),
      await open(pack([lines[0]!, ...lines.slice(5)]), `verify-copy-x4-${stamp}`),
      await open(pack(king), `verify-copy-x5-${stamp}`),
      await open(pack([lines[0]!.replace('"format":1', '"format":99'), ...lines.slice(1)]), `verify-copy-x6-${stamp}`),
      await open(first.file, "Not An Address!")
    ];
    same(refused.map(({ status }) => status), [409, 400, 400, 400, 400, 400, 400, 400], "a taken address, a wrong or cut file, a missing record and a made-up platform owner are refused");
    same(await mine(), before, "and leave no half shop behind, with nobody and nothing of it");
    same(await AuditLogModel.countDocuments({ actorId: platform._id, action: { $in: ["store.copy_made", "store.copy_opened"] } }), 5, "the log knows about every copy");
    const ownerToken = signAuthToken({ userId: String((await UserModel.findOne({ email: mail("owner") }).setOptions(everywhere))!._id), role: "store_admin", storeId: rescued.data.store._id });
    same((await fetch(`${API_BASE_URL}/api/stores/${rescued.data.store._id}/copy`, { headers: { Authorization: `Bearer ${ownerToken}` } })).status, 403, "only the platform owner makes copies");
  } finally {
    for (const _id of made) {
      const store = await StoreModel.findById(_id);
      if (store) await removeTestStore(store);
    }
    await AuditLogModel.deleteMany({ actorId: platform._id });
    await UserModel.deleteOne({ _id: platform._id }).setOptions(everywhere);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
