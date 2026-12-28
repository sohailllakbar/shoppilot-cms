/**
 * A shop moves to a web address of its own: which lines are right, that nobody takes the name of somebody else, that
 * old links lead to the new address, and that the shop goes back when the name dies. The internet is made up here.
 *
 *   pnpm --filter @shoppilot/api run verify own-address
 */
import type { Look } from "../utils/address-check.js";

// Before anything reads it.
process.env.STOREFRONT_URL = "https://{slug}.shops.example.com";

const { connectDatabase, disconnectDatabase } = await import("../config/database.js");
const { tenantContextStorage } = await import("../context/tenant-context.js");
const { NotificationModel } = await import("../models/notification.model.js");
const { StoreModel } = await import("../models/store.model.js");
const service = await import("../services/ownAddress.service.js");
const { shopUrlOf } = await import("../utils/shop-url.js");
const { removeTestStore } = await import("./removeTestStore.js");

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const [noor, other] = await StoreModel.create([1, 2].map((index) => ({ name: `Verify Address ${index}`, slug: `verify-address-${index}-${stamp}`, status: "active" as const })));
  if (!noor || !other) throw new Error("No stores");
  const name = `verify-${stamp}.pk`;
  const ours = "203.0.114.10";
  const targetOf = (store: { slug: string }) => `${store.slug}.shops.example.com`;

  // What stands on the internet. A test changes it like an owner, a company or a fault would.
  const net = { cname: {} as Record<string, string[]>, numbers: { [targetOf(noor)]: [ours], [targetOf(other)]: [ours] } as Record<string, string[]>, texts: {} as Record<string, string[]>, visit: { [targetOf(noor)]: "works", [targetOf(other)]: "works" } as Record<string, Awaited<ReturnType<Look["visit"]>>> };
  const look: Look = { cname: async (at) => net.cname[at] ?? [], numbers: async (at) => net.numbers[at] ?? [], texts: async (at) => net.texts[at] ?? [], visit: async (at) => net.visit[at] ?? "nothing" };

  const as = <T>(store: { id: string }, work: () => Promise<T>) => tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, work);
  const refused = (work: Promise<unknown>) => work.then(() => "allowed", (error: { statusCode?: number }) => error.statusCode);
  const check = (store: { id: string }) => as(store, async () => (await service.checkOwnAddress(look)).own!);
  const urlOf = async (store: { id: string }) => shopUrlOf((await StoreModel.findById(store.id))!);
  const at = async (host: string) => {
    const { slug, goTo, isUnknown } = await service.findShopAt(host);
    return [slug, goTo, isUnknown];
  };
  const old = `https://${targetOf(noor)}`;

  try {
    // --- Writing the lines ---
    same(await Promise.all(["noor", "com.pk", "10.0.0.1", "shops.example.com", "someone.shops.example.com"].map((text) => as(noor, () => refused(service.wishForAddress(text, look))))), [400, 400, 400, 400, 400], "names that cannot be, and our own, are refused");
    const wish = await as(noor, () => service.wishForAddress(`https://${name}/`, look));
    same([wish.own!.name, wish.own!.other, wish.own!.state, wish.own!.lines.map(({ type, name: line, value }) => `${type} ${line} ${value}`)], [name, `www.${name}`, "lines", [`CNAME www ${targetOf(noor)}`, `A @ ${ours}`]], "the owner sees which two lines to write");
    same([await at(name), await service.mayHaveCertificate(name), service.isShopOrigin(`https://${name}`)], [[null, null, true], false, false], "writing a name down gives nothing yet");

    net.numbers[name] = ["198.41.0.4"];
    same((await check(noor)).lines.map(({ state, found }) => [state, found]), [["missing", []], ["wrong", ["198.41.0.4"]]], "it says which line is missing and which leads somewhere else");
    net.numbers[name] = [ours];
    const unproven = await check(noor);
    same([unproven.state, unproven.lines.at(-1)!.type, unproven.lines.at(-1)!.name], ["proof", "TXT", "_shoppilot"], "a number alone does not say which shop it is, so one more line proves it");

    // --- The name of somebody else ---
    await as(other, () => service.wishForAddress(name, look));
    same((await check(other)).state, "proof", "a second shop can write the same name, and gets nothing for it");
    net.cname[`www.${name}`] = [targetOf(noor)];
    const proven = await check(noor);
    same([proven.state, proven.lines.map(({ state }) => state)], ["lock", ["right", "right"]], "with the name of the shop in the line it is proven, and only the certificate is missing");
    same([await service.mayHaveCertificate(name), await service.mayHaveCertificate(`www.${name}`), await service.mayHaveCertificate(`x.${name}`), await service.mayHaveCertificate(targetOf(noor)), await service.mayHaveCertificate("nobody.shops.example.com"), await service.mayHaveCertificate("shops.example.com")], [true, true, false, true, false, true], "certificates are only made for proven names and our own shops");
    same([await at(name), await urlOf(noor), service.isShopOrigin(`https://${name}`), service.isShopOrigin(`https://x.${name}`)], [[noor.slug, null, false], old, true, false], "the shop opens there already, but nobody is sent there yet");
    net.texts[`_shoppilot.${name}`] = [`shop-${(await StoreModel.findById(other.id))!.ownAddress!.code}`];
    same(await as(other, () => refused(service.checkOwnAddress(look))), 409, "a name that is in use cannot be taken");
    net.texts = {};

    // --- Open ---
    net.visit[name] = "other";
    same((await check(noor)).state, "elsewhere", "another website at this name is noticed");
    net.visit[name] = "works";
    same((await check(noor)).state, "open", "when everything is right, it is open");
    same([await at(name), await at(`www.${name}`), await at(targetOf(noor)), await at(targetOf(other)), await at(`shop.${name}`), await at("shops.example.com"), await at(`${other.slug}.some-host.com`), await at("10.0.0.1")], [[noor.slug, null, false], [noor.slug, `https://${name}`, false], [noor.slug, `https://${name}`, false], [other.slug, null, false], [null, null, true], [null, null, false], [null, null, false], [null, null, false]], "the old address and www lead to the new one, and other shops stay where they are");
    same(await urlOf(noor), `https://${name}`, "emails use the new address");
    await check(noor);
    same(await as(noor, async () => await NotificationModel.countDocuments({ title: new RegExp(`at ${name}`) })), 1, "the owner is told, once");

    // --- It dies, and comes back ---
    const passes = async (hours: number) => {
      const store = (await StoreModel.findById(noor.id))!;
      const back = (date?: Date | null) => (date ? new Date(date.getTime() - hours * 3_600_000) : date);
      await StoreModel.updateOne({ _id: noor._id }, { $set: { "ownAddress.checkedAt": back(store.ownAddress!.checkedAt), ...(store.ownAddress!.failingSince ? { "ownAddress.failingSince": back(store.ownAddress!.failingSince) } : {}) } });
      await StoreModel.updateOne({ _id: other._id }, { $set: { "ownAddress.checkedAt": new Date() } });
      await service.checkDueAddresses(look);
    };
    net.visit[targetOf(noor)] = net.visit[name] = "nothing";
    await passes(2);
    same((await as(noor, () => service.getOwnAddress(look))).own!.state, "open", "when all our shops are silent, it is not the fault of the name");
    net.visit[targetOf(noor)] = "works";
    await passes(2);
    same([(await as(noor, () => service.getOwnAddress(look))).own!.state, await urlOf(noor)], ["silent", `https://${name}`], "a name that is silent for a moment keeps the shop");
    await passes(4);
    same([await urlOf(noor), (await at(targetOf(noor)))[1], (await as(noor, () => service.getOwnAddress(look))).own!.hasStopped], [old, null, true], "after some hours shoppers go to the old address again");
    same(await as(noor, async () => await NotificationModel.countDocuments({ title: `${name} does not open any more`, priority: "urgent" })), 1, "and the owner is told");
    net.visit[name] = "works";
    await passes(25);
    same(await urlOf(noor), `https://${name}`, "when it works again, the shop goes back there by itself");

    // --- Sold to somebody else ---
    net.cname[`www.${name}`] = [targetOf(other)];
    same([(await check(other)).state, await urlOf(other), await urlOf(noor), (await at(name))[0]], ["open", `https://${name}`, old, other.slug], "whoever bought the name later can have it, and the old shop is at its old address again");

    // --- Enough of it ---
    await as(other, () => service.removeOwnAddress(look));
    same([await urlOf(other), await at(name), service.isShopOrigin(`https://${name}`)], [`https://${targetOf(other)}`, [null, null, true], false], "removing it leads everybody back");
  } finally {
    await removeTestStore(noor);
    await removeTestStore(other);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
