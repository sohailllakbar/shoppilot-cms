/**
 * Fills one temporary store with a record of every kind, then lets the owner of another store try every
 * admin address of the API (the list in routes/access.routes.txt) with the first store's ids. Nothing may
 * be shown, changed or deleted, and a record may not be slipped into the other store either.
 *
 *   pnpm --filter @shoppilot/api run verify borders
 */
import { createECDH } from "node:crypto";
import { readFileSync } from "node:fs";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { AdminSessionModel } from "../models/adminSession.model.js";
import { CartModel } from "../models/cart.model.js";
import { PaymentAccountModel } from "../models/paymentAccount.model.js";
import { StockRequestModel } from "../models/stockRequest.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import { signAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";
// In every text of the first store, so it is easy to see when one of them shows up in an answer.
const secret = "Onlyforstorea";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

type Answer = { status: number; text: string; data: Record<string, unknown> };

const openStore = async (name: string, stamp: number) => {
  const store = await StoreModel.create({ name, slug: `verify-borders-${name.toLowerCase()}-${stamp}`, status: "active" });
  const owner = await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, () =>
    UserModel.create({ name: "Verify Owner", email: `verify-borders-${name.toLowerCase()}-${stamp}@example.invalid`, password: `Borders-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id })
  );
  const token = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
  const call = async (method: string, path: string, body?: unknown, signedIn = true): Promise<Answer> => {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...(signedIn ? { Authorization: `Bearer ${token}` } : {}) },
      body: method === "GET" ? undefined : JSON.stringify(body ?? {})
    });
    const text = await response.text();
    return { status: response.status, text, data: ((JSON.parse(text || "{}") as { data?: Record<string, unknown> }).data ?? {}) };
  };
  return { store, owner, call };
};

/** The id of the record in an answer such as { data: { banner: { _id } } }. */
const idIn = ({ data }: Answer) => {
  const record = Object.values(data).find((value): value is { _id?: string; id?: string } => Boolean(value) && typeof value === "object" && !Array.isArray(value));
  return record?._id ?? record?.id ?? "";
};

/** Everything a store owns, as the database holds it. Times of a sign-in or a look do not count. */
const contentsOf = async (storeId: unknown) => {
  const parts = await Promise.all(
    tenantScopedModels.map(async (model) => [model.modelName, await model.collection.find({ storeId: storeId as never }, { sort: { _id: 1 } }).toArray()] as const)
  );
  return JSON.stringify(parts.filter(([name]) => !name.includes("Audit")));
};

/** The kinds of record that are no longer the same. */
const changedKinds = (before: string, after: string) => {
  const kinds = (text: string) => new Map((JSON.parse(text) as Array<[string, unknown]>).map(([name, records]) => [name, JSON.stringify(records)]));
  const then = kinds(before);
  return [...kinds(after)].filter(([name, records]) => then.get(name) !== records).map(([name]) => name);
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const [a, b] = await Promise.all([openStore("A", stamp), openStore("B", stamp)]);

  try {
    // Also names the other store as the owner of each record, which must be ignored.
    const add = async (path: string, body: Record<string, unknown>, signedIn = true) => {
      const answer = await a.call("POST", path, { ...body, storeId: b.store.id }, signedIn);
      if (answer.status >= 300) throw new Error(`FAILED: could not prepare ${path}: ${answer.status} ${answer.text.slice(0, 300)}`);
      return idIn(answer);
    };

    const bodies: Record<string, Record<string, unknown>> = {
      categories: { name: secret, slug: "only-a" },
      banners: { title: secret, image: "https://example.invalid/a.jpg", type: "promotional", position: "homepage_middle" },
      collections: { name: secret, slug: "only-a" },
      coupons: { code: "ONLYA", title: secret, discountType: "fixed", discountValue: 100 },
      faqs: { question: `${secret} question?`, answer: `${secret} answer` },
      navigation: { label: secret, location: "header", type: "custom", linkType: "custom", linkValue: "/only-a" },
      pages: { title: secret, slug: "only-a", content: `${secret} content` },
      articles: { title: secret, slug: "only-a", content: `${secret} content` },
      "gift-cards": { amount: 100, kind: "present", name: secret, message: secret },
      // Every month, so that it is still in the list of this month when the year is over.
      "earnings/expenses": { label: secret, amount: 100, month: "2026-12", isMonthly: true },
      "page-sections": { pageKey: "home", type: "newsletter", title: secret },
      "announcement-bar/items": { text: secret, message: secret, startDate: "2030-01-01", endDate: "2030-02-01" },
      notifications: { title: secret, message: secret },
      "shipping/zones": { name: secret, cities: ["Lahore"], baseShippingFee: 100 },
      "tax/rules": { name: secret, ruleType: "gst", rate: 5 },
      "product-attributes/groups": { name: secret, slug: "only-a" },
      "product-attributes/definitions": { name: secret, label: secret, slug: "only-a", key: "only_a", type: "text" }
    };
    const ids: Record<string, string> = {};
    const prepared = await Promise.allSettled(Object.entries(bodies).map(async ([name, body]) => void (ids[name] = await add(name.startsWith("announcement") ? `/api/cms/${name}` : `/api/${name}`, body))));
    const unprepared = prepared.flatMap((result) => (result.status === "rejected" ? [String(result.reason)] : []));
    if (unprepared.length) throw new Error(unprepared.join("\n"));

    const person = { customerName: secret, customerEmail: "only-a@example.invalid", customerPhone: "0300 0000000" };
    bodies.products = { name: secret, slug: "only-a", category: ids.categories, price: 1000, stock: 9, sku: "ONLY-A" };
    ids.products = await add("/api/products", bodies.products);
    const partner = await add("/api/products", { ...bodies.products, slug: "only-a-2", sku: "ONLY-A-2" });
    bodies.offers = { name: secret, products: [ids.products, partner], percent: 10 };
    ids.offers = await add("/api/offers", bodies.offers);
    const line = { product: ids.products, name: secret, price: 1000, quantity: 1, image: "" };
    ids.orders = await add("/api/orders", { ...person, shippingAddress: secret, items: [line], deliveryFee: 0, discount: 0, paymentMethod: "cash_on_delivery" });
    bodies.inventory = { product: ids.products, quantity: 9, warehouseLocation: secret };
    bodies.reviews = { product: ids.products, customerName: secret, customerEmail: person.customerEmail, rating: 5, comment: `${secret} comment` };
    bodies.payments = { orderId: ids.orders, ...person, amount: 1000, paymentMethod: "cod", paymentProvider: "cod" };
    bodies.returns = { ...person, orderId: ids.orders, requestType: "return", reason: "size_issue", items: [{ productId: ids.products, name: secret, quantity: 1 }], requestedRefundAmount: 100 };
    [ids.inventory, ids.reviews, ids.payments, ids.returns, ids.invoices] = await Promise.all([
      add("/api/inventory", bodies.inventory),
      add("/api/reviews/staff", bodies.reviews),
      add("/api/payments", bodies.payments),
      add("/api/returns", bodies.returns),
      add(`/api/invoices/order/${ids.orders}`, {})
    ]);
    [ids["contact/messages"], ids["newsletter/subscribers"]] = await Promise.all([
      add("/api/contact/messages", { name: secret, email: person.customerEmail, subject: secret, message: `${secret} message text` }, false),
      add("/api/newsletter/subscribe", { email: person.customerEmail, name: secret }, false)
    ]);
    const soldOut = await add("/api/products", { ...bodies.products, slug: "only-a-sold-out", sku: "ONLY-A-0", stock: 0 });
    await add("/api/stock-requests", { product: soldOut, phone: "0300 0000000", name: secret }, false);
    ids["stock-requests"] = String((await StockRequestModel.collection.findOne({ storeId: a.store._id }))?._id);
    await add("/api/auth/register", { name: secret, email: person.customerEmail, password: `Shopper-${stamp}` }, false);
    ids.customers = person.customerEmail;
    await a.call("PATCH", `/api/customers/email/${person.customerEmail}`, { notes: secret });
    // Not running, so it leaves the prices of the other records alone.
    bodies.sales = { name: secret, percent: 10, isActive: false };
    ids.sales = await add("/api/sales", bodies.sales);
    ids.team = idIn(await a.call("POST", "/api/team", { name: secret, email: `verify-borders-helper-${stamp}@example.invalid`, staffTier: "staff" }));
    // A bag that was left at the checkout two hours ago.
    await a.call("PATCH", "/api/settings", { bagRemindersEnabled: true });
    await a.call("POST", "/api/cart", { product: ids.products, quantity: 1 });
    await a.call("POST", "/api/cart/contact", { customerName: secret, customerPhone: person.customerPhone });
    await CartModel.collection.updateOne({ storeId: a.store._id }, { $set: { updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), "contact.phone": "0309 9999999" } });
    ids["left-bags"] = String((await CartModel.collection.findOne({ storeId: a.store._id }))?._id);
    // A phone that hears about nothing, so this check rings nowhere.
    const phoneKey = createECDH("prime256v1");
    phoneKey.generateKeys();
    ids["push/devices"] = await add("/api/push/devices", { endpoint: "https://fcm.googleapis.com/fcm/send/verify", p256dh: phoneKey.getPublicKey().toString("base64url"), auth: "c2l4dGVlbiBieXRlcyBvaw", name: secret, kinds: [] });
    // Two shops have the same company, so its name is no secret. That their keys stay apart is in verify-card-door.
    ids["card-payments/companies"] = "only-a";
    await PaymentAccountModel.create({ storeId: a.store._id, company: "only-a", locked: secret, isTest: false, isOn: true });
    ids["auth/sessions"] = String((await AdminSessionModel.create({ user: a.owner._id, storeId: a.store._id, device: secret }))._id);
    // Its id is an order.
    ids["day-messages"] = ids.orders;
    ids["earnings/orders"] = ids.orders;
    await UserModel.collection.updateOne({ _id: a.owner._id }, { $set: { name: secret } });

    const owned = JSON.parse(await contentsOf(a.store._id)) as Array<[string, unknown[]]>;
    const leakedIn = JSON.parse(await contentsOf(b.store._id)) as Array<[string, unknown[]]>;
    assert(leakedIn.flatMap(([, records]) => records).length === 1, "naming another store in a request puts nothing into it");
    assert(owned.filter(([, records]) => records.length).length >= 18, "the first store has a record of every kind");
    // Searches by the email and code, because an answer may repeat the searched word itself.
    const listPaths = ["products", "orders", "gift-cards?show=all", "customers", "coupons", "inventory", "inventory/shelf", "invoices", "payments", "returns", "reviews", "contact/messages", "newsletter/subscribers", "notifications", "shipping/zones", "tax/rules", "sales", "offers", "left-bags", "day-messages", "push/devices", "auth/safety", "team", "search?q=only-a", "analytics/overview", "analytics/recent-activity", "articles", "earnings", "earnings/costs", "orders?search=only-a", "customers?search=only-a"];
    const readable = async (store: typeof a) => {
      const answers = await Promise.all(listPaths.map((path) => store.call("GET", `/api/${path}`)));
      return listPaths.filter((_path, index) => answers[index]!.status !== 200 || answers[index]!.text.includes(secret));
    };
    const own = await readable(a);
    assert(own.length >= listPaths.length - 2, `the first store's owner does see these records (${own.length} of ${listPaths.length} lists)`);
    // From here on only the other owner does anything.
    const before = await contentsOf(a.store._id);

    // --- What the owner of store B sends to each address ---
    const extra: Record<string, unknown> = {
      name: "Changed", isActive: false, status: "resolved", priority: "high", isRead: true, isFeatured: true, note: "x", notes: "x", internalNotes: "x", reason: "x", adminNotes: "x", quantity: 1, quantityChanged: 1, amount: 1,
      stockStatus: "discontinued", invoiceStatus: "sent", amountPaid: 1, paymentStatus: "failed", failureReason: "x", refundedAmount: 1, requestStatus: "under_review", approvedRefundAmount: 1,
      rejectionReason: "x", itemCondition: "unused", cancellationReason: "x", paymentReference: "x", paymentMethod: "cod", assignedTo: b.owner.id, lowStockThreshold: 1, expectedRevision: 0
    };
    const statusOf: Record<string, unknown> = { orders: "confirmed", pages: "draft", reviews: "approved", "newsletter/subscribers": "unsubscribed", "contact/messages": "resolved", "stock-requests": "told" };

    const addresses = readFileSync(new URL("../routes/access.routes.txt", import.meta.url), "utf8")
      .trim()
      .split(/\r?\n/)
      .map((row) => row.split(/\s+/) as [string, string, ...string[]])
      .filter(([, path, ...who]) => path.includes(":") && who.includes("owner") && !who.includes("customer") && !path.includes(":pageKey"));
    const problems: string[] = [];
    let tried = 0;

    const attack = async ([method, path]: [string, string, ...string[]]) => {
      const name = Object.keys(ids).filter((key) => path.startsWith(`/api/${key}/`) || path.startsWith(`/api/cms/${key}/`)).sort((x, y) => y.length - x.length)[0];
      if (!name) return void problems.push(`${method} ${path}: this check has no record for it yet`);
      const values: Record<string, string | undefined> = { ":id": ids[name], ":productId": ids.products, ":orderId": ids.orders, ":invoiceId": ids.invoices, ":email": person.customerEmail, ":invoiceNumber": "INV", ":company": ids["card-payments/companies"] };
      const url = path.replace(/:\w+/g, (key) => encodeURIComponent(values[key] ?? "unknown"));
      // Without its category, because that belongs to the first store too and would be refused before the product is looked up.
      const { category: _category, ...own } = bodies[name] ?? {};
      const isWholeRecord = path.endsWith("/:id") && Boolean(bodies[name]);
      // These refuse fields they do not know, before they look for the record.
      const sent = name === "team" ? { isActive: false } : name === "push/devices" ? { kinds: ["order"] } : name === "card-payments/companies" ? { isOn: false, keys: { secret: "x" } } : { ...(isWholeRecord ? own : extra), ...(statusOf[name] ? { status: statusOf[name] } : {}), ...(path.endsWith("/came-back") ? { reason: "refused" } : {}), ...(name === "day-messages" ? { kind: "review" } : {}), ...(name === "earnings/orders" ? { parcel: 1 } : {}) };
      const answer = await b.call(method, url, sent);
      tried += 1;
      if (answer.text.includes(secret)) problems.push(`${method} ${path} showed the other store's words`);
      // A list for somebody else's order or customer may simply be empty.
      const isEmptyList = method === "GET" && answer.status === 200 && Object.values(answer.data).every((value) => !Array.isArray(value) || !value.length);
      if (answer.status !== 404 && !isEmptyList) problems.push(`${method} ${path} answered ${answer.status}: ${answer.text.slice(0, 160)}`);
    };
    for (let start = 0; start < addresses.length; start += 8) await Promise.all(addresses.slice(start, start + 8).map(attack));

    if (problems.length) throw new Error(`FAILED: ${problems.length} addresses did not say "not found":\n${problems.join("\n")}`);
    assert(tried > 100, `all ${tried} addresses answered "not found" to the owner of another store`);
    const untouched = async (message: string) => {
      const changed = changedKinds(before, await contentsOf(a.store._id));
      assert(changed.length === 0, `${message} ${changed.join(" ")}`);
    };
    await untouched("not one record of the first store was changed or deleted");

    // --- Lists, and records that point at the other store ---
    const foreign = await readable(b);
    assert(foreign.length === 0, `no list, search or report shows them to the other owner ${foreign.join(" ")}`);

    const pointing = await Promise.all([
      b.call("POST", "/api/products", { ...bodies.products, slug: "b-product", sku: "B-1" }),
      b.call("POST", "/api/orders", { ...person, shippingAddress: "x", items: [line], deliveryFee: 0, discount: 0, paymentMethod: "cash_on_delivery" }),
      b.call("POST", "/api/inventory", bodies.inventory),
      b.call("PATCH", "/api/inventory/shelf", { product: ids.products, from: 9, to: 3 }),
      b.call("PUT", "/api/earnings/costs", { costs: [{ product: ids.products, cost: 5 }] }),
      b.call("POST", "/api/reviews/staff", bodies.reviews),
      b.call("POST", "/api/offers", bodies.offers),
      b.call("POST", "/api/payments", bodies.payments),
      b.call("POST", "/api/returns", bodies.returns),
      b.call("POST", "/api/cart", { product: ids.products, quantity: 1 }),
      b.call("POST", "/api/coupons/validate", { code: "ONLYA", orderAmount: 5000 })
    ]);
    const accepted = pointing.map((answer, index) => `${index}:${answer.status}`).filter((text) => !/:(400|404)$/.test(text));
    assert(accepted.length === 0, `nothing can be made that points at the other store's records ${accepted.join(" ")}`);
    const ownCategory = idIn(await b.call("POST", "/api/categories", { name: "Own", slug: "own" }));
    const withForeign = await b.call("POST", "/api/products", { name: "Own product", slug: "own-product", category: ownCategory, price: 10, stock: 1, sku: "OWN-1", goesWith: [ids.products] });
    assert(withForeign.status === 201 && !withForeign.text.includes(ids.products!) && !withForeign.text.includes(secret), "a product cannot be shown beside one of the other store");
    await untouched("and the first store is still exactly the same");
  } finally {
    await Promise.all([removeTestStore(a.store), removeTestStore(b.store)]);
  }
};

run()
  .catch((error) => {
    logger.error("verify-store-borders failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
