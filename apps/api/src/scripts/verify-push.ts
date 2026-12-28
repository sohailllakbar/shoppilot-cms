/**
 * News on the phone, with a real database and a stand-in for the makers of browsers: who hears about an order, and
 * who does not (another shop, somebody who left, a phone from before the last password, a kind they switched off).
 * Works in its own temporary stores.
 *
 *   pnpm --filter @shoppilot/api run verify push
 */
import { createECDH } from "node:crypto";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { NotificationModel, type Notification } from "../models/notification.model.js";
import { PushDeviceModel, type NewsKind } from "../models/pushDevice.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { changePushDevice, forgetPushDevice, listPushDevices, pushNews, removePushDevice, savePushDevice, tryPushDevice } from "../services/push.service.js";
import { ApiError } from "../utils/api-error.js";
import { savePushDeviceSchema } from "../validations/push.validation.js";
import { removeTestStore } from "./removeTestStore.js";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

const refusal = async (work: Promise<unknown>) => work.then(() => 200, (error: unknown) => (error instanceof ApiError ? error.statusCode : 500));

const phone = (name: string, kinds?: NewsKind[]) => {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return savePushDeviceSchema.parse({
    body: { endpoint: `https://fcm.googleapis.com/fcm/send/${name}`, p256dh: ecdh.getPublicKey().toString("base64url"), auth: Buffer.from("sixteen bytes ok").toString("base64url"), name, ...(kinds ? { kinds } : {}) }
  }).body;
};

const realFetch = globalThis.fetch;
let rang: string[] = [];
const answers = new Map<string, number>();

const run = async () => {
  await connectDatabase();
  await PushDeviceModel.init();
  const stamp = Date.now();
  const [store, other] = await Promise.all(["push", "push-other"].map((name) => StoreModel.create({ name: `Verify ${name}`, slug: `verify-${name}-${stamp}`, status: "active" })));

  // Never the real carriers: this says who would have rung.
  globalThis.fetch = (async (address: string | URL | Request) => {
    const name = String(address).split("/").pop()!;
    rang.push(name);
    return new Response(null, { status: answers.get(name) ?? 201 });
  }) as typeof fetch;

  const inside = <T>(shop: typeof store, work: () => Promise<T>) => tenantContextStorage.run({ storeId: shop!.id, role: null, userId: null, isPlatformAdmin: false }, work);
  const person = (shop: typeof store, name: string) =>
    UserModel.create({ name, email: `verify-push-${name}-${stamp}@example.invalid`, password: `Push-${stamp}`, role: "store_admin", staffTier: "owner", storeId: shop!._id });
  const notice = async (category: Notification["category"]) => {
    rang = [];
    const made = await NotificationModel.create({ title: "New order: Rs 1,000", message: "Ali, 1 piece.", category, recipientType: "all_admins", actionUrl: "/orders/1" });
    await pushNews(made);
    return [...rang].sort();
  };

  try {
    const stranger = await inside(other, () => person(other, "stranger"));
    await inside(other, () => savePushDevice(stranger.id, phone("other-shop")));

    await inside(store, async () => {
      const [owner, helper] = await Promise.all([person(store, "owner"), person(store, "helper")]);
      const mine = await savePushDevice(owner.id, phone("owner"));
      const theirs = await savePushDevice(helper.id, phone("helper", ["order", "stock"]));
      same(mine.kinds, ["order", "payment", "contact"], "a new phone hears about orders, money and messages");
      same(await notice("order"), ["helper", "owner"], "an order rings on every phone of this shop, and not in another one");
      same(await notice("payment"), ["owner"], "somebody who switched money off does not hear about it");
      same(await notice("stock"), ["helper"], "and hears about stock if they like");
      same(await notice("system"), [], "other news stays under the bell");

      await changePushDevice(owner.id, mine.id, { kinds: [] });
      same(await notice("order"), ["helper"], "a phone can be told to be quiet");
      same((await savePushDevice(owner.id, phone("owner"))).kinds, [], "opening the admin again does not turn it on by itself");
      await changePushDevice(owner.id, mine.id, { kinds: ["order"] });

      same(await refusal(changePushDevice(helper.id, mine.id, { kinds: [] })), 404, "nobody changes the phone of somebody else");
      same(await refusal(removePushDevice(helper.id, mine.id)), 404, "nobody removes the phone of somebody else");
      same(await refusal(tryPushDevice(helper.id, mine.id)), 404, "nobody rings the phone of somebody else");
      same((await listPushDevices(helper.id)).devices.map(({ name }) => name), ["helper"], "everybody sees only their own");
      same(await refusal(tryPushDevice(owner.id, mine.id)), 200, "trying it out works");

      await UserModel.updateOne({ _id: helper._id }, { isActive: false });
      same(await notice("order"), ["owner"], "somebody who left hears nothing");
      await UserModel.updateOne({ _id: helper._id }, { isActive: true, passwordChangedAt: new Date(Date.now() + 1000) });
      same(await notice("order"), ["owner"], "a phone from before the last password hears nothing");
      await PushDeviceModel.updateOne({ _id: theirs.id }, { seenAt: new Date(Date.now() + 2000) });
      same(await notice("order"), ["helper", "owner"], "after signing in again it does");

      await savePushDevice(helper.id, phone("owner"));
      same((await listPushDevices(owner.id)).devices.length, 0, "when somebody else signs in on a phone, it is theirs");
      await forgetPushDevice(owner.id, phone("owner").endpoint);
      same((await listPushDevices(helper.id)).devices.length, 2, "and the one before cannot sign it out");
      await forgetPushDevice(helper.id, phone("owner").endpoint);
      same(await notice("order"), ["helper"], "after signing out a phone is quiet");

      answers.set("helper", 500);
      await notice("order");
      same((await listPushDevices(helper.id)).devices.length, 1, "a carrier with a bad day loses nobody");
      answers.set("helper", 410);
      await notice("order");
      same((await listPushDevices(helper.id)).devices.length, 0, "a phone that is gone leaves the list");

      for (let each = 0; each < 12; each += 1) await savePushDevice(owner.id, phone(`many-${each}`));
      same((await listPushDevices(owner.id)).devices.length, 10, "one person has ten devices at most");
    });
  } finally {
    globalThis.fetch = realFetch;
    await Promise.all([store, other].map((shop) => removeTestStore(shop!)));
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
