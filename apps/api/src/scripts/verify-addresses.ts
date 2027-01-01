/**
 * Sends a parcel in each of the 21 countries, over real HTTP: the checkout asks for what the address needs
 * there, the order by hand does too, and an account keeps its addresses. Nobody reads the addresses of
 * somebody else. Works in its own temporary store.
 *
 *   pnpm --filter @shoppilot/api run verify addresses
 */
import { randomUUID } from "node:crypto";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { places } from "../shopKits/places.js";
import { addressFormOf } from "../utils/address.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Parts = { city?: string; region?: string; postcode?: string; addressCode?: string };
type Answer<T> = { status: number; message: string; fields: string[]; data: T };
type Placed = { order: Parts & { _id: string; shippingAddress: string; street: string; country: string } };
type Saved = Parts & { id: string; name: string; street: string; text: string };
type Book = { addresses: Saved[]; form: { country: string } };

/** What a shopper types there, and how the parcel has to read. Written out by hand. */
const typed: Record<string, [Parts, string]> = {
  "United States": [{ city: "Austin", region: "TX", postcode: "78701" }, "1 Long Road, Austin, TX 78701"],
  "United Kingdom": [{ city: "London", postcode: "sw1a2aa" }, "1 Long Road, London, SW1A 2AA"],
  "United Arab Emirates": [{ city: "Dubai Marina", region: "Dubai" }, "1 Long Road, Dubai Marina, Dubai"],
  "Saudi Arabia": [{ city: "Riyadh", postcode: "12214", addressCode: "RRRD2929" }, "1 Long Road, RRRD2929, Riyadh 12214"],
  Germany: [{ city: "Berlin", postcode: "10115" }, "1 Long Road, 10115 Berlin"],
  Singapore: [{ postcode: "018956" }, "1 Long Road, Singapore 018956"],
  Pakistan: [{ city: "Lahore" }, "1 Long Road, Lahore"]
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Addresses", slug: `verify-addresses-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Olga Owner", email: `verify-addresses-${stamp}@example.invalid`, password: `Places-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const ownerToken = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
      const by = { createdBy: owner._id, updatedBy: owner._id };
      const category = await CategoryModel.create({ name: "Scarves", slug: "scarves", ...by });
      const scarf = await ProductModel.create({ name: "Scarf", slug: "scarf", category: category._id, price: 1000, stock: 500, sku: `PLACE-${stamp}`, ...by });

      let visitor = 0;
      const send = async <T>(method: string, path: string, body?: unknown, token = ""): Promise<Answer<T>> => {
        // Each request comes from another visitor, so the limit for one of them does not count here.
        visitor += 1;
        const response = await fetch(`${API_BASE_URL}/api${path}`, {
          method,
          headers: { "Content-Type": "application/json", "x-store-slug": store.slug, "x-forwarded-for": `10.9.${Math.floor(visitor / 250)}.${(visitor % 250) + 1}`, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: body === undefined ? undefined : JSON.stringify(body)
        });
        const answer = (await response.json()) as { message?: string; data?: T; errors?: Array<{ field: string }> };
        return { status: response.status, message: answer.message ?? "", fields: (answer.errors ?? []).map(({ field }) => field), data: answer.data as T };
      };
      const must = async <T>(method: string, path: string, body?: unknown, token = "") => {
        const answer = await send<T>(method, path, body, token);
        if (answer.status >= 400) throw new Error(`FAILED: ${method} ${path} answered ${answer.status}: ${answer.message}`);
        return answer.data;
      };
      const moveTo = (country: string) => must("PATCH", "/settings", { country, deliveryFee: 100, freeDeliveryThreshold: 0, cashOnDeliveryEnabled: true }, ownerToken);
      const person = { customerName: "Sara Khan", customerEmail: `sara-${stamp}@example.invalid`, customerPhone: "0300 1234567", shippingAddress: "1 Long Road", paymentMethod: "cash_on_delivery" };
      const fillBag = (token = "") => must<{ guestToken: string }>("POST", "/cart", { product: scarf.id, quantity: 1 }, token);

      // --- 1. A parcel in every country ---
      for (const { country } of places) {
        await moveTo(country);
        const form = addressFormOf(country);
        const [parts, text] = typed[country] ?? [{ city: "Town", region: form.region?.choices?.[0]?.[0] ?? form.region?.example, postcode: form.postcode?.example }, ""];
        const { guestToken } = await fillBag();
        const { delivery } = await must<{ delivery: { address: { country: string; region: unknown; postcode: unknown } } }>("POST", "/checkout/summary", { city: parts.city }, guestToken);
        same([delivery.address.country, Boolean(delivery.address.region), Boolean(delivery.address.postcode)], [country, Boolean(form.region), Boolean(form.postcode)], `${country}: the checkout says which fields an address has`);
        const needed = [...(form.region?.isRequired ? ["region"] : []), ...(form.postcode?.isRequired ? ["postcode"] : [])];
        if (needed.length) {
          const short = await send("POST", "/checkout", { ...person, city: "Town" }, guestToken);
          same([short.status, short.fields], [400, needed], `${country}: an order without ${needed.join(" and ")} is asked about, with the name of the field`);
        }
        const { order } = await must<Placed>("POST", "/checkout", { ...person, ...parts }, guestToken);
        same([order.street, order.country, text ? order.shippingAddress : ""], ["1 Long Road", country, text], `${country}: the parcel is ordered${text ? `, to "${text}"` : ""}`);
      }

      // --- 2. The same on the invoice and in an order by hand ---
      await moveTo("United States");
      const byHand = { from: "phone", items: [{ product: scarf.id, quantity: 1 }], paymentMethod: "cash_on_delivery", customerName: "Tom Hill", customerPhone: "512 555 0199", shippingAddress: "500 Congress Ave", city: "Austin" };
      const short = await send("POST", "/orders/by-hand", { ...byHand, ticket: randomUUID() }, ownerToken);
      same([short.status, short.fields], [400, ["region", "postcode"]], "an order by hand asks for the same");
      const { order: taken } = await must<Placed>("POST", "/orders/by-hand", { ...byHand, region: "TX", postcode: "787010001", ticket: randomUUID() }, ownerToken);
      same([taken.shippingAddress, taken.city, taken.region, taken.postcode], ["500 Congress Ave, Austin, TX 78701-0001", "Austin", "TX", "78701-0001"], "and keeps every part");
      const { invoice } = await must<{ invoice: { shippingAddress: { addressLine1: string } } }>("POST", `/invoices/order/${taken._id}`, undefined, ownerToken);
      same(invoice.shippingAddress.addressLine1, "500 Congress Ave, Austin, TX 78701-0001", "the invoice has the whole address");
      // As orders were before their address had parts.
      await OrderModel.collection.updateOne({ storeId: store._id, customerName: "Tom Hill" }, { $unset: { street: "", region: "", postcode: "", addressCode: "", country: "" } });
      const find = async () => (await must<{ people: Array<Parts & { name: string; address: string }> }>("GET", "/orders/by-hand/people?search=5550199", undefined, ownerToken)).people.map(({ address, city, region, postcode }) => [address, city, region, postcode]);
      same(await find(), [["500 Congress Ave, Austin, TX 78701-0001", "Austin", "", ""]], "an older order still brings its whole address back");
      await must("POST", "/orders/by-hand", { ...byHand, region: "TX", postcode: "78701", ticket: randomUUID() }, ownerToken);
      same(await find(), [["500 Congress Ave", "Austin", "TX", "78701"]], "and a newer one each part in its own field");

      // --- 3. The addresses in an account ---
      const signUp = async (name: string) => (await must<{ token: string }>("POST", "/auth/register", { name, email: `${name.toLowerCase()}-${stamp}@example.invalid`, password: `Shopper-${stamp}` })).token;
      const [mia, leo] = [await signUp("Mia"), await signUp("Leo")];
      const mine = "/customers/me/addresses";
      const home = { customerName: "Mia Stone", customerPhone: "512 555 0100", shippingAddress: "1 Main St", city: "Boston", region: "MA", postcode: "02108" };
      const refused = await send("POST", mine, { ...home, postcode: "2108" }, mia);
      same([refused.status, refused.fields], [400, ["postcode"]], "an address that cannot be right is not kept");
      await must("POST", mine, home, mia);
      const work = (await must<Book>("POST", mine, { ...home, shippingAddress: "9 Work Ave" }, mia)).addresses;
      same(work.map(({ text }) => text), ["9 Work Ave, Boston, MA 02108", "1 Main St, Boston, MA 02108"], "the newest address comes first");
      same((await must<Book>("POST", mine, { ...home, city: "BOSTON" }, mia)).addresses.map(({ street }) => street), ["1 Main St", "9 Work Ave"], "the same one twice is kept once");
      const [, second] = (await must<Book>("GET", mine, undefined, mia)).addresses;
      const moved = (await must<Book>("PUT", `${mine}/${second!.id}`, { ...home, shippingAddress: "10 Work Ave", isFirst: true }, mia)).addresses;
      same(moved.map(({ id, street }) => [id === second!.id, street]), [[true, "10 Work Ave"], [false, "1 Main St"]], "one is changed, and is the usual one now");

      same((await must<Book>("GET", mine, undefined, leo)).addresses, [], "somebody else has no addresses");
      same([(await send("PUT", `${mine}/${second!.id}`, home, leo)).status, (await send("GET", mine)).status, (await send("GET", mine, undefined, ownerToken)).status], [404, 401, 403], "and cannot change hers; nobody else can look");
      await must("DELETE", `${mine}/${second!.id}`, undefined, leo);
      same((await must<Book>("GET", mine, undefined, mia)).addresses.length, 2, "or take it away");
      const elsewhere = JSON.stringify([await must("GET", "/auth/me", undefined, mia), await must("GET", "/customers/me", undefined, mia), await must("GET", "/customers", undefined, ownerToken)]);
      same([elsewhere.includes("Work Ave"), elsewhere.includes("addresses")], [false, false], "no other answer carries the addresses along");

      // The answer to the order does not wait for this.
      const streets = async (count: number) => {
        for (let attempt = 0; attempt < 40; attempt += 1) {
          const { addresses } = await must<Book>("GET", mine, undefined, leo);
          if (addresses.length === count) return addresses.map(({ name, street }) => [name, street]);
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
        return [];
      };
      await fillBag(leo);
      const order = { ...person, customerName: "Leo Hart", city: "Boston", region: "MA", postcode: "02108" };
      await must("POST", "/checkout", { ...order, keepAddress: true }, leo);
      same(await streets(1), [["Leo Hart", "1 Long Road"]], "an address is kept from the checkout when the shopper wants that");
      await fillBag(leo);
      await must("POST", "/checkout", { ...order, shippingAddress: "2 Secret Lane" }, leo);
      same((await must<Book>("GET", mine, undefined, leo)).addresses.map(({ street }) => street), ["1 Long Road"], "and only then");

      for (let number = 2; number <= 10; number += 1) await must("POST", mine, { ...home, shippingAddress: `${number} Full Street` }, leo);
      const eleventh = await send("POST", mine, { ...home, shippingAddress: "11 Full Street" }, leo);
      same([eleventh.status, eleventh.message], [400, "You can keep 10 addresses. Please take one away first."], "there is room for ten");
      same((await must<Book>("DELETE", `${mine}/${second!.id}`, undefined, mia)).addresses.map(({ street }) => street), ["1 Main St"], "one is taken away");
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
