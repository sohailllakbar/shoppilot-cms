/**
 * A shop in Pakistan sends to other countries, over real HTTP: the owner makes a price for them, a shopper
 * sees it before paying, and nothing goes to a country without one. The same in an order by hand, in the
 * account and for taxes. Works in its own temporary store.
 *
 *   pnpm --filter @shoppilot/api run verify other-countries
 */
import { randomUUID } from "node:crypto";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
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

type Answer<T> = { status: number; message: string; fields: string[]; data: T };
type Zone = { _id: string; name: string; countries: string[]; cities: string[]; supportsCOD: boolean; notes?: string };
type Summary = { deliveryFee: number; totalAmount: number; tax: { lines: Array<{ amount: number }> }; delivery: { countries: string[]; country: string; isAbroad: boolean; isSentTo: boolean; cashOnDelivery: boolean; estimatedDays: string; problem: string; cities: string[]; address: { country: string } } };
type Placed = { order: { _id: string; shippingAddress: string; country: string; deliveryFee: number; totalAmount: number } };
type Book = { addresses: Array<{ id: string; country: string; text: string }>; countries: string[]; form: { country: string } };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Countries", slug: `verify-countries-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Olga Owner", email: `verify-countries-${stamp}@example.invalid`, password: `World-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const ownerToken = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
      const by = { createdBy: owner._id, updatedBy: owner._id };
      const category = await CategoryModel.create({ name: "Scarves", slug: "scarves", ...by });
      const scarf = await ProductModel.create({ name: "Scarf", slug: "scarf", category: category._id, price: 1000, stock: 500, sku: `WORLD-${stamp}`, ...by });

      let visitor = 0;
      const send = async <T>(method: string, path: string, body?: unknown, token = ""): Promise<Answer<T>> => {
        // Each request comes from another visitor, so the limit for one of them does not count here.
        visitor += 1;
        const response = await fetch(`${API_BASE_URL}/api${path}`, {
          method,
          headers: { "Content-Type": "application/json", "x-store-slug": store.slug, "x-forwarded-for": `10.11.${Math.floor(visitor / 250)}.${(visitor % 250) + 1}`, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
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
      const fillBag = async (quantity: number, token = "") => (await must<{ guestToken: string }>("POST", "/cart", { product: scarf.id, quantity }, token)).guestToken;
      const summaryOf = async (quantity: number, asked: object) => must<Summary>("POST", "/checkout/summary", asked, await fillBag(quantity));
      const person = { customerName: "Sara Khan", customerEmail: `sara-${stamp}@example.invalid`, customerPhone: "+974 3312 3456", shippingAddress: "1 Long Road", city: "Doha", country: "Qatar", paymentMethod: "bank_transfer" };
      const order = async (changes: object, quantity = 1) => send<Placed>("POST", "/checkout", { ...person, ...changes }, await fillBag(quantity));
      const atHome = { country: "", city: "Lahore", customerPhone: "0300 1234567", paymentMethod: "cash_on_delivery" };

      await must("PATCH", "/settings", { country: "Pakistan", deliveryFee: 200, freeDeliveryThreshold: 5000, cashOnDeliveryEnabled: true, bankTransferEnabled: true, payTo: [{ kind: "bank", name: "Test Bank", title: "Verify Countries", number: "000123" }] }, ownerToken);

      // --- 1. A shop that only sends at home ---
      const before = await summaryOf(1, { city: "Lahore" });
      same([before.delivery.countries, before.deliveryFee, before.delivery.isAbroad], [["Pakistan"], 200, false], "without an area for other countries there is nothing to choose");
      const tooEarly = await order({});
      same([tooEarly.status, tooEarly.message, tooEarly.fields], [400, "We do not deliver to Qatar yet.", ["country"]], "and an order from another country is refused");

      // --- 2. The owner chooses countries and prices ---
      const zone = (body: object) => send<{ zone: Zone }>("POST", "/shipping/zones", body, ownerToken);
      const gulf = await zone({ name: "Gulf", countries: ["United Arab Emirates", "Qatar"], baseShippingFee: 3500, estimatedDeliveryDays: "5-7 days", notes: "Ask Ali" });
      same([gulf.status, gulf.data.zone.countries, gulf.data.zone.cities, gulf.data.zone.supportsCOD], [201, ["United Arab Emirates", "Qatar"], [], false], "an area for two countries, where nobody pays the courier unless the owner says so");
      same((await zone({ name: "Britain", countries: ["Atlantis"], baseShippingFee: 6000, freeShippingThreshold: 8000 })).status, 400, "a country has to be one from the list");
      same((await zone({ name: "Britain", countries: ["UK"], baseShippingFee: 6000, freeShippingThreshold: 8000 })).data.zone.countries, ["United Kingdom"], "a second area has a price of its own, and a short name of a country is understood");
      const taken = await zone({ name: "More", countries: ["Oman", "Qatar"], baseShippingFee: 1 });
      same([taken.status, taken.message], [409, "Qatar is already in “Gulf”"], "a country cannot have two prices");
      const own = await zone({ name: "Home", countries: ["Pakistan"], baseShippingFee: 1 });
      same([own.status, own.message], [400, "Pakistan is your own country. Its price is in your store settings."], "the shop's own country is no other country");
      same([(await zone({ name: "Both", countries: ["Oman"], cities: ["Lahore"], baseShippingFee: 1 })).status, (await zone({ name: "None", baseShippingFee: 1 })).status], [400, 400], "an area is either for cities or for countries");
      const list = await must<{ countries: string[]; zones: Zone[] }>("GET", "/shipping/zones?limit=100", undefined, ownerToken);
      same([list.zones.length, list.countries.includes("Qatar"), list.countries.includes("Pakistan")], [2, true, false], "the owner gets the list to choose from, without the shop's own country");
      const open = await must<{ zones: Zone[] }>("GET", "/shipping/zones/active");
      same([open.zones.flatMap(({ countries }) => countries).sort(), open.zones.some(({ notes }) => notes)], [["Qatar", "United Arab Emirates", "United Kingdom"], false], "everybody can see where the shop sends, but not the notes");

      // --- 3. The shopper sees the price before paying ---
      const qatar = await summaryOf(6, { country: "Qatar", paymentMethod: "bank_transfer" });
      same(qatar.delivery.countries, ["Pakistan", "Qatar", "United Arab Emirates", "United Kingdom"], "the checkout offers these countries, the shop's own first");
      same([qatar.deliveryFee, qatar.totalAmount, qatar.delivery.estimatedDays, qatar.delivery.cashOnDelivery, qatar.delivery.address.country], [3500, 9500, "5-7 days", false, "Qatar"], "Qatar has its price without a city, and free delivery at home does not count there");
      same([(await summaryOf(7, { country: "United Kingdom" })).deliveryFee, (await summaryOf(8, { country: "United Kingdom" })).deliveryFee], [6000, 0], "free delivery in an area counts from its own amount");
      same([(await summaryOf(1, { city: "Lahore" })).deliveryFee, (await summaryOf(6, { city: "Lahore", country: "Pakistan" })).deliveryFee], [200, 0], "at home everything costs what it did");
      const canada = await summaryOf(1, { country: "Canada" });
      same([canada.delivery.isSentTo, canada.delivery.problem], [false, "We do not deliver to Canada yet."], "a country without a price says so");

      // --- 4. The order ---
      const refused = await order({ country: "Canada", customerPhone: "+1 416 555 0100" });
      same([refused.status, refused.fields], [400, ["country"]], "nothing can be ordered to Canada");
      const cash = await order({ paymentMethod: "cash_on_delivery" });
      same([cash.status, cash.message], [400, "Cash on delivery is not available in Qatar. Please choose another way to pay."], "nobody pays a courier in Qatar");
      const noCode = await order({ customerPhone: "3312 3456" });
      same([noCode.status, noCode.fields], [400, ["customerPhone"]], "a phone number needs its country code");
      const sent = await order({});
      const placed = sent.data.order;
      same([sent.status, placed.country, placed.shippingAddress, placed.deliveryFee, placed.totalAmount], [201, "Qatar", "1 Long Road, Doha, Qatar", 3500, 4500], "the parcel to Qatar is ordered at the price that was shown");
      const noPostcode = await order({ country: "United Kingdom", city: "London", customerPhone: "+44 20 7946 0000" });
      same([noPostcode.status, noPostcode.fields], [400, ["postcode"]], "a parcel to London needs what an address has there");
      const london = await order({ country: "United Kingdom", city: "London", postcode: "sw1a1aa", customerPhone: "+44 20 7946 0000" });
      same([london.status, london.data.order.shippingAddress], [201, "1 Long Road, London, SW1A 1AA, United Kingdom"], "and has its country on the last line");
      const home = await order(atHome);
      same([home.status, home.data.order.shippingAddress, home.data.order.deliveryFee], [201, "1 Long Road, Lahore", 200], "a parcel at home reads as before");
      const { invoice } = await must<{ invoice: { shippingAddress: { addressLine1: string } } }>("POST", `/invoices/order/${placed._id}`, undefined, ownerToken);
      same(invoice.shippingAddress.addressLine1, "1 Long Road, Doha, Qatar", "the invoice has the country");

      // --- 5. An order by hand ---
      const byHand = { from: "whatsapp", items: [{ product: scarf.id, quantity: 1 }], paymentMethod: "bank_transfer", customerName: "Omar Ali", customerPhone: "+971 50 123 4567", shippingAddress: "Villa 9", city: "Jumeirah", region: "Dubai", country: "United Arab Emirates" };
      const quote = await must<{ deliveryFee: number; countries: string[]; problem: string; address: { country: string } }>("POST", "/orders/by-hand/quote", byHand, ownerToken);
      same([quote.deliveryFee, quote.countries.length, quote.problem, quote.address.country], [3500, 4, "", "United Arab Emirates"], "an order by hand has the same price and the same countries");
      same((await must<{ problem: string }>("POST", "/orders/by-hand/quote", { ...byHand, country: "Canada" }, ownerToken)).problem, "We do not deliver to Canada yet.", "and the same answer for the others");
      const taken2 = await must<Placed>("POST", "/orders/by-hand", { ...byHand, ticket: randomUUID() }, ownerToken);
      same(taken2.order.shippingAddress, "Villa 9, Jumeirah, Dubai, United Arab Emirates", "it is written down with its country");
      const { people } = await must<{ people: Array<{ country: string; address: string }> }>("GET", "/orders/by-hand/people?search=Omar", undefined, ownerToken);
      same(people.map(({ country, address }) => [country, address]), [["United Arab Emirates", "Villa 9"]], "the next order to the same person knows the country");
      same((await must<{ deliveryFee: number; address: { country: string } }>("POST", "/orders/by-hand/quote", { ...byHand, from: "counter", paymentMethod: "cash" }, ownerToken)).address.country, "Pakistan", "what is sold at the counter stays at home");

      // --- 6. Taxes ---
      await must("POST", "/tax/rules", { name: "GST", ruleType: "gst", calculationType: "percentage", rate: 10, country: "Pakistan" }, ownerToken);
      await must("PATCH", "/settings", { taxEnabled: true }, ownerToken);
      same([(await summaryOf(1, { city: "Lahore" })).tax.lines.map(({ amount }) => amount), (await summaryOf(1, { country: "Qatar" })).tax.lines], [[100], []], "a tax of the shop's own country is not charged on what leaves it");

      // --- 7. The account ---
      const { token } = await must<{ token: string }>("POST", "/auth/register", { name: "Mia", email: `mia-${stamp}@example.invalid`, password: `Shopper-${stamp}` });
      const mine = "/customers/me/addresses";
      same((await must<Book>("GET", `${mine}?country=United%20Kingdom`, undefined, token)).form.country, "United Kingdom", "the account can ask for the fields of another country");
      const doha = { customerName: "Mia Stone", customerPhone: "+974 3312 0000", country: "Qatar", shippingAddress: "Street 840", city: "Doha" };
      const unserved = await send("POST", mine, { ...doha, country: "Canada" }, token);
      same([unserved.status, unserved.message, unserved.fields], [400, "We do not deliver to Canada yet.", ["country"]], "an address where nothing is sent is not kept");
      const kept = await must<Book>("POST", mine, doha, token);
      same(kept.addresses.map(({ country, text }) => [country, text]), [["Qatar", "Street 840, Doha, Qatar"]], "one in Qatar is");

      // --- 8. The owner stops sending there ---
      const off = await must<{ zone: Zone }>("PATCH", `/shipping/zones/${gulf.data.zone._id}/status`, { isActive: false }, ownerToken);
      same(off.zone.countries.length, 2, "an area is switched off");
      const book = await must<Book>("GET", mine, undefined, token);
      same([book.countries, book.addresses.length], [["Pakistan", "United Kingdom"], 1], "its countries are no longer offered, and the address is not lost");
      same((await order({})).fields, ["country"], "and nothing can be ordered there any more");
      same((await order(atHome)).status, 201, "at home everybody orders as before");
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
