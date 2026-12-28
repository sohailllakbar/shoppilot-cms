/**
 * Signing in over real HTTP: the second step, spare codes, guessing, a lost phone, and the list of devices. Works in
 * its own temporary store.
 *
 *   pnpm --filter @shoppilot/api run verify sign-in
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { env } from "../config/env.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { AdminSessionModel } from "../models/adminSession.model.js";
import { PushDeviceModel } from "../models/pushDevice.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { codeAt, openSecret } from "../utils/second-step.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";
const everywhere = { skipTenantScope: true };

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Data = {
  token: string;
  needsCode: boolean;
  ticket: string;
  secret: string;
  address: string;
  spareCodes: string[];
  spareCodesLeft: number;
  secondStep: { isOn: boolean; spareCodesLeft: number };
  devices: Array<{ id: string; device: string; isThis: boolean }>;
  members: Array<{ name: string; hasSecondStep: boolean }>;
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Sign In", slug: `verify-sign-in-${stamp}`, status: "active" });
  const password = `Sign-in-${stamp}`;

  // Every call from an address of its own: the limit for one visitor is not what is tried here.
  let visitor = 0;
  const send = async (method: string, path: string, body?: unknown, token = "", fromStore = false) => {
    visitor += 1;
    const response = await fetch(`${API_BASE_URL}/api${path}`, {
      method,
      headers: { "Content-Type": "application/json", "x-forwarded-for": `10.1.${visitor >> 8}.${visitor & 255}`, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(fromStore ? { "x-store-slug": store.slug } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    return { status: response.status, data: ((await response.json()) as { data?: Data }).data ?? ({} as Data) };
  };

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const add = (name: string, staffTier: "owner" | "staff") =>
        UserModel.create({ name, email: `verify-sign-in-${name}-${stamp}@example.invalid`, password, role: "store_admin", staffTier, storeId: store._id });
      const [owner, helper] = await Promise.all([add("owner", "owner"), add("helper", "staff")]);
      const signIn = (device: string, person = owner, fromStore = false) => send("POST", "/auth/login", { email: person.email, password, device }, "", fromStore);
      const works = async (token: string) => (await send("GET", "/auth/me", undefined, token)).status;
      const devicesOf = async (token: string) => (await send("GET", "/auth/safety", undefined, token)).data.devices.map(({ device, isThis }) => `${device}${isThis ? " (this)" : ""}`);

      // --- Devices ---
      const phone = (await signIn("Android phone, Chrome")).data.token;
      const laptop = (await signIn("Windows computer, Edge")).data.token;
      same(await devicesOf(laptop), ["Windows computer, Edge (this)", "Android phone, Chrome"], "the list shows where somebody is signed in");
      const lost = (await send("GET", "/auth/safety", undefined, laptop)).data.devices[1]!.id;
      await PushDeviceModel.create({ user: owner._id, session: lost, endpoint: "https://fcm.googleapis.com/fcm/send/lost", p256dh: "x", auth: "x", kinds: [] });
      const stranger = (await signIn("Mac, Safari", helper)).data.token;
      same((await send("DELETE", `/auth/sessions/${lost}`, undefined, stranger)).status, 404, "nobody signs somebody else out");
      same((await send("DELETE", `/auth/sessions/${lost}`, undefined, laptop)).status, 200, "a lost phone can be signed out from another device");
      same([await works(phone), await works(laptop), await PushDeviceModel.countDocuments({})], [401, 200, 0], "it is out at once, and hears no news anymore");

      const tablet = (await signIn("iPad, Safari")).data.token;
      await send("POST", "/auth/sessions/end-others", undefined, laptop);
      same([await works(tablet), await works(laptop), await works(stranger)], [401, 200, 200], "all others can be signed out at once, but only one's own");
      await send("POST", "/auth/logout", undefined, laptop);
      same(await works(laptop), 401, "after signing out a stolen token is worth nothing");
      const old = (await signIn("Old computer")).data.token;
      await AdminSessionModel.updateMany({ user: owner._id }, { $set: { seenAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) } });
      same(await works(old), 401, "a device that was not used for two weeks signs in again");

      const before = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
      const keeps = (await signIn("Keeps")).data.token;
      const mine = (await send("GET", "/auth/safety", undefined, keeps)).data.devices[0]!.id;
      await PushDeviceModel.create({ user: owner._id, session: mine, endpoint: "https://fcm.googleapis.com/fcm/send/mine", p256dh: "x", auth: "x", kinds: [] });
      const goes = (await signIn("Goes")).data.token;
      await new Promise((resolve) => setTimeout(resolve, 1100));
      const renewed = (await send("PATCH", "/auth/password", { currentPassword: password, password: `${password}-new` }, keeps)).data.token;
      same([await works(renewed), await works(keeps), await works(goes), await works(before)], [200, 401, 401, 401], "a new password keeps only this device signed in, with a new token");
      same([await devicesOf(renewed), await PushDeviceModel.countDocuments({})], [["Keeps (this)"], 1], "it stays the same device, and still hears the news");
      await UserModel.updateOne({ _id: owner._id }, { $set: { password: (await UserModel.findById(helper._id).select("+password").lean())!.password } });

      // --- Switching the second step on ---
      const here = (await signIn("Laptop")).data.token;
      same((await send("POST", "/auth/second-step/start", { password: "a guess" }, here)).status, 400, "a computer that was left open is not enough to switch it on");
      const { secret, address } = (await send("POST", "/auth/second-step/start", { password }, here)).data;
      same([secret.length, address.startsWith("otpauth://totp/ShopPilot:")], [32, true], "the code app gets a secret");
      same((await signIn("Laptop")).data.needsCode, undefined, "nothing changes before the first right code");
      const locked = (await UserModel.findById(owner._id).select("+secondStep").lean())!.secondStep!.pending!;
      same(locked.includes(secret), false, "the database holds the secret only locked");
      const bytes = openSecret(locked, env.jwtSecret)!;
      const code = (shift = 0) => codeAt(bytes, Math.floor(Date.now() / 30_000) + shift);
      const fresh = () => UserModel.updateOne({ _id: owner._id }, { $set: { "secondStep.lastStep": 0 } }).setOptions(everywhere);
      const wrongCode = () => ["000000", "111111", "222222", "333333"].find((guess) => ![-1, 0, 1, 2].some((shift) => code(shift) === guess))!;
      same((await send("POST", "/auth/second-step/confirm", { code: wrongCode() }, here)).status, 400, "a wrong first code does not switch it on");
      const { spareCodes } = (await send("POST", "/auth/second-step/confirm", { code: code() }, here)).data;
      same(spareCodes.length, 10, "the first right code does, and gives ten spare codes");

      // --- Signing in with it ---
      const enter = async (typed: string, ticket?: string) => send("POST", "/auth/login/code", { ticket: ticket ?? (await signIn("Phone")).data.ticket, code: typed, device: "Phone" });
      const first = await signIn("Phone");
      same([first.status, first.data.needsCode, first.data.token], [200, true, undefined], "a right password alone gets no further");
      same(await works(first.data.ticket), 401, "what it gives cannot be used as a sign-in");
      same((await signIn("Phone", owner, true)).status, 403, "the sign-in of the store is no way around it");
      await fresh();
      const now = code();
      const twice = await Promise.all([enter(now), enter(now), enter(now)]);
      same(twice.map(({ status }) => status).sort(), [200, 400, 400], "one code lets one person in, also when it is sent three times at once");
      same(await works(twice.find(({ status }) => status === 200)!.data.token), 200, "and then everything works as before");

      const spare = await enter(` ${spareCodes[0]!.toUpperCase()} `);
      same([spare.status, spare.data.spareCodesLeft], [200, 9], "a spare code works without the phone");
      same((await enter(spareCodes[0]!)).status, 400, "and only once");

      // --- Guessing ---
      const { ticket } = (await signIn("Thief")).data;
      const guesses = await Promise.all(Array.from({ length: 25 }, () => enter(wrongCode(), ticket)));
      same([guesses.filter(({ status }) => status === 400).length, guesses.filter(({ status }) => status === 429).length], [10, 15], "after ten wrong codes no more are looked at, also when they come all at once");
      await fresh();
      same((await enter(code())).status, 429, "then even the right one waits");
      same((await enter(spareCodes[1]!)).status, 200, "but the owner still gets in with a spare code");
      same((await enter(code())).status, 200, "and then the app works again too");

      // --- New spare codes, and off ---
      await fresh();
      same((await send("POST", "/auth/second-step/spare-codes", { password: "a guess", code: code() }, here)).status, 400, "new spare codes need the password");
      const freshCodes = (await send("POST", "/auth/second-step/spare-codes", { password, code: code() }, here)).data.spareCodes;
      same([freshCodes.length, (await enter(spareCodes[2]!)).status, (await enter(freshCodes[0]!)).status], [10, 400, 200], "new spare codes make the old ones worthless");
      same((await send("POST", "/auth/second-step/off", { password, code: "wrong-wrong-wrong" }, here)).status, 400, "switching it off needs a code");
      same((await send("POST", "/auth/second-step/off", { password, code: freshCodes[1] }, here)).status, 200, "and works with a spare one");
      same(typeof (await signIn("Phone")).data.token, "string", "then the password is enough again");

      // --- Somebody of the team has lost everything ---
      const helpers = (await signIn("Phone", helper)).data.token;
      await send("POST", "/auth/second-step/start", { password }, helpers);
      const helperLock = (await UserModel.findById(helper._id).select("+secondStep").lean())!.secondStep!.pending!;
      await send("POST", "/auth/second-step/confirm", { code: codeAt(openSecret(helperLock, env.jwtSecret)!, Math.floor(Date.now() / 30_000)) }, helpers);
      same((await send("GET", "/team", undefined, here)).data.members.map(({ name, hasSecondStep }) => `${name} ${hasSecondStep}`).sort(), ["helper true", "owner false"], "the owner sees who has it");
      same((await send("DELETE", `/team/${owner.id}/second-step`, undefined, helpers)).status, 403, "a helper cannot take it from the owner");
      same((await send("DELETE", `/team/${helper.id}/second-step`, undefined, here)).status, 200, "the owner can help somebody of the team");
      same([await works(helpers), typeof (await signIn("New phone", helper)).data.token], [401, "string"], "the lost phone is out, and the password is enough again");

      // --- Somebody who only looks into the shop ---
      const visiting = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id, impersonatedBy: { userId: owner.id, email: "platform@example.invalid" } });
      const refused = await Promise.all([send("GET", "/auth/safety", undefined, visiting), send("POST", "/auth/second-step/start", { password }, visiting), send("POST", "/auth/sessions/end-others", undefined, visiting)]);
      same(refused.map(({ status }) => status), [403, 403, 403], "the platform owner cannot touch the sign-in of a shop owner this way");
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
