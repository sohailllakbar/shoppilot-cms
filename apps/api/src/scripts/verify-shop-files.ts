/**
 * All orders and customers of a shop for a spreadsheet, over real HTTP: none is missing and none comes twice, days are
 * days of the shop, and only owners and managers may take them. Works in its own temporary store.
 *
 *   pnpm --filter @shoppilot/api run verify shop-files
 */
import mongoose from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CustomerProfileModel } from "../models/customerProfile.model.js";
import { OrderModel } from "../models/order.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel, type StaffTier } from "../models/user.model.js";
import { getStoreTimeZone } from "../services/settings.service.js";
import { signAuthToken } from "../utils/jwt.js";
import { startOfDayInTimeZone } from "../utils/timezone.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Data = { orders: Array<{ _id: string; customerName: string; dayMessages?: unknown; ticket?: string }>; customers: Array<{ key: string; name: string; notes: string; orders: number; hasAccount: boolean }>; next: string | null };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Files", slug: `verify-files-${stamp}`, status: "active" });
  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const tiers: StaffTier[] = ["owner", "manager", "staff", "viewer"];
      const team = await UserModel.create(tiers.map((staffTier) => ({ name: staffTier, email: `verify-files-${staffTier}-${stamp}@example.invalid`, password: `Files-${stamp}`, role: "store_admin" as const, staffTier, storeId: store._id })));
      const ask = async (path: string, who = 0) => {
        const response = await fetch(`${API_BASE_URL}/api/files/${path}`, { headers: { Authorization: `Bearer ${signAuthToken({ userId: team[who]!.id, role: "store_admin", storeId: store.id })}` } });
        return { status: response.status, data: ((await response.json()) as { data?: Data }).data ?? ({} as Data) };
      };

      const zone = await getStoreTimeZone();
      const day = startOfDayInTimeZone(new Date(Date.UTC(2026, 4, 10, 12)), zone);
      const at = (minutes: number) => new Date(day.getTime() + minutes * 60_000);
      const order = (index: number, createdAt: Date, extra: object = {}) => ({ storeId: store._id, customerName: `Buyer ${index}`, customerEmail: `buyer${index % 700}@example.invalid`, customerPhone: "03001234567", items: [{ product: new mongoose.Types.ObjectId(), name: "Ring", price: 100, quantity: 1, total: 100 }], subtotal: 100, totalAmount: 100, paymentMethod: "cash_on_delivery", source: "storefront", createdAt, updatedAt: createdAt, ...extra });
      await OrderModel.insertMany([...Array.from({ length: 2300 }, (_, index) => order(index, at(-60 * 24 * 20 + index))), order(9001, at(-1)), order(9002, at(0)), order(9003, at(60 * 24 - 1)), order(9004, at(60 * 24)), order(9005, at(5), { source: "test" })]);
      await UserModel.create({ name: "Only An Account", email: `zz-account-${stamp}@example.invalid`, password: `Files-${stamp}`, role: "customer", storeId: store._id });
      await CustomerProfileModel.create({ email: "buyer3@example.invalid", internalNotes: "Likes gold" });

      const all: string[] = [];
      let parts = 0;
      for (let after: string | null = ""; after !== null; parts += 1) {
        const { data } = await ask(`orders${after ? `?after=${after}` : ""}`);
        all.push(...data.orders.map(({ _id }) => _id));
        after = data.next;
      }
      same([parts, all.length, new Set(all).size], [3, 2304, 2304], "all orders come in parts, none twice, and no test orders");
      const may = (await ask("orders?from=2026-05-10&to=2026-05-10")).data;
      same([may.orders.map(({ customerName }) => customerName), may.next], [["Buyer 9002", "Buyer 9003"], null], "one day is a day of the shop, from its first minute to its last");
      same([(await ask("orders?from=2026-05-11&to=2026-05-10")).status, (await ask("orders?from=2026-13-40")).status], [400, 400], "days that make no sense are refused");

      const { customers, next } = (await ask("customers")).data;
      same([customers.length, new Set(customers.map(({ key }) => key)).size, next], [701, 701, null], "everybody who bought or has an account is there once");
      same([customers.find(({ key }) => key === "buyer3@example.invalid")?.notes, customers.at(-1)?.hasAccount, customers.at(-1)?.orders], ["Likes gold", true, 0], "with the notes of the shop, and people who never bought");

      const doors = await Promise.all(tiers.map(async (_, who) => [(await ask("orders", who)).status, (await ask("customers", who)).status]));
      same(doors, [[200, 200], [200, 200], [403, 403], [403, 403]], "only owners and managers may take them along");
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
