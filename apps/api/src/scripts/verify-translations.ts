/**
 * A shop in two languages, over real HTTP: the owner's list of texts, saving, what a shopper gets,
 * search in the second language, the title for search engines, and that another shop sees nothing of it.
 * Works in its own temporary stores and removes them afterwards. It never asks the assistant.
 *
 *   pnpm --filter @shoppilot/api run verify translations
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { OrderModel } from "../models/order.model.js";
import { StoreModel } from "../models/store.model.js";
import { TranslationModel } from "../models/translation.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Listed = { items: Array<{ key: string; where: string; field: string; source: string; text: string; by: string | null }>; pagination: { total: number } };
type Summary = { language: string | null; kinds: Array<{ kind: string; total: number; done: number }> };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const open = async (name: string) => {
    const store = await StoreModel.create({ name, slug: `${name.toLowerCase().replace(/ /g, "-")}-${stamp}`, status: "active" });
    const hire = async (staffTier: "owner" | "viewer") => {
      const user = await UserModel.create({ name: staffTier, email: `${staffTier}-${store.slug}@example.invalid`, password: `Words-${stamp}`, role: "store_admin", staffTier, storeId: store._id });
      return signAuthToken({ userId: user.id, role: "store_admin", storeId: store.id });
    };
    const tokens = { owner: await hire("owner"), viewer: await hire("viewer") };
    const send = async <T>(method: string, path: string, body?: unknown, who: keyof typeof tokens | null = "owner", guestToken?: string) => {
      const token = who ? tokens[who] : guestToken;
      const response = await fetch(`${API_BASE_URL}${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
      const answer = (await response.json()) as { data?: T; words?: Record<string, string> };
      return { status: response.status, data: answer.data as T, words: answer.words ?? null };
    };
    return { store, send };
  };

  const shops: Array<Awaited<ReturnType<typeof open>>> = [];
  try {
    const noor = await open("Verify Two Languages");
    shops.push(noor);
    const other = await open("Verify One Language");
    shops.push(other);

    same((await noor.send<Summary>("GET", "/api/translations/summary")).data.language, null, "a new shop has one language");
    same((await noor.send("GET", "/api/translations?kind=products")).status, 400, "the list asks to choose a second language first");
    for (const shop of shops) same((await shop.send("PATCH", "/api/settings", { language: "en", secondLanguage: "ur" })).status, 200, "the owner chooses Urdu");

    for (const { send } of shops) {
      const { data } = await send<{ category: { _id: string } }>("POST", "/api/categories", { name: "Lawn suits", slug: "lawn-suits" });
      const made = await send("POST", "/api/products", { name: "Mint kurta", slug: "mint-kurta", sku: `TWO-${stamp}`, category: data.category._id, price: 4000, stock: 4, description: "Soft lawn for hot days.", images: ["https://photos.example.com/front.jpg"], colors: ["Mint green"], sizes: ["S", "M"] });
      same(made.status, 201, "a product is there");
    }

    const list = async (query: string) => (await noor.send<Listed>("GET", `/api/translations?${query}`)).data.items;
    same((await list("kind=products")).map(({ source }) => source), ["Mint kurta", "Soft lawn for hot days.", "Mint green"], "the list has what a shopper reads of a product, without its sizes");
    same((await list("kind=groups")).map(({ where, field, source }) => [where, field, source]), [["Lawn suits", "name", "Lawn suits"]], "and the name of a category with its place");

    const items = [{ source: "Mint kurta", text: "پودینہ کرتا" }, { source: "Mint green", text: "پودینہ سبز" }, { source: "Lawn suits", text: "لان کے سوٹ" }];
    same([(await noor.send("PUT", "/api/translations", { items }, "viewer")).status, (await noor.send("PUT", "/api/translations", { items }, null)).status], [403, 401], "only the owner and managers write them");
    same((await noor.send("PUT", "/api/translations", { items })).status, 200, "the owner saves three");
    same([(await list("kind=products")).map(({ source }) => source), (await list("kind=products&show=done")).map(({ text, by }) => [text, by])], [["Soft lawn for hot days."], [["پودینہ کرتا", "hand"], ["پودینہ سبز", "hand"]]], "the list shows what is missing, and what is done");
    const { kinds } = (await noor.send<Summary>("GET", "/api/translations/summary")).data;
    same(kinds.filter(({ kind }) => kind === "products" || kind === "groups").map(({ total, done }) => [total, done]), [[3, 2], [1, 1]], "it counts them");

    type Shown = { product: { name: string } };
    const urdu = await noor.send<Shown>("GET", "/api/products/slug/mint-kurta?_lang=ur", undefined, null);
    same([urdu.data.product.name, urdu.words?.["Mint kurta"], urdu.words?.["Mint green"]], ["Mint kurta", "پودینہ کرتا", "پودینہ سبز"], "a shopper gets the words along with the product");
    same([(await noor.send("GET", "/api/products/slug/mint-kurta", undefined, null)).words, (await other.send("GET", "/api/products/slug/mint-kurta?_lang=ur", undefined, null)).words], [null, null], "not in the first language, and not in another shop");

    const search = async (words: string, language = "&_lang=ur") => (await noor.send<{ items: Array<{ name: string }> }>("GET", `/api/products?search=${encodeURIComponent(words)}${language}`, undefined, null)).data.items.map(({ name }) => name);
    // The last one has the Arabic letters of another keyboard.
    same([await search("کرتا"), await search("لان"), await search("پودينه كرتا"), await search("جوتے")], [["Mint kurta"], ["Mint kurta"], ["Mint kurta"], []], "a shopper finds it with Urdu words, also by its category");
    same([await search("kurta"), await search("کرتا", "")], [["Mint kurta"], []], "English words still work, and the English shop stays as it was");

    type Seo = { page: { title: string; titleStart: string; description: string } };
    const seo = async (path: string) => (await noor.send<Seo>("GET", `/api/seo/page?path=${path}&_lang=ur`, undefined, null)).data.page;
    const [product, category] = [await seo("/products/mint-kurta"), await seo("/categories/lawn-suits")];
    same([product.title.startsWith("پودینہ کرتا | "), product.description, category.description], [true, "Soft lawn for hot days.", "Browse products in لان کے سوٹ"], "search engines get the names in Urdu");

    // An order remembers the language, for the emails about it. The names in it stay in the first one, for the owner.
    const { items: categories } = (await noor.send<{ items: Array<{ _id: string }> }>("GET", "/api/categories", undefined, null)).data;
    const { product: scarf } = (await noor.send<{ product: { _id: string } }>("POST", "/api/products", { name: "Silk scarf", slug: "silk-scarf", sku: `TWO-SCARF-${stamp}`, category: categories[0]!._id, price: 1000, stock: 4 })).data;
    const buy = async (language: string) => {
      const bag = (await noor.send<{ guestToken: string }>("POST", `/api/cart${language}`, { product: scarf._id, quantity: 1 }, null)).data;
      const person = { customerName: "Ayesha Khan", customerEmail: "ayesha@example.invalid", customerPhone: "0300 1234567", shippingAddress: "House 1, Street 2", city: "Lahore", paymentMethod: "cash_on_delivery" };
      const placed = await noor.send<{ order: { _id: string } }>("POST", `/api/checkout${language}`, person, null, bag.guestToken);
      const order = await OrderModel.findById(placed.data.order._id).setOptions({ skipTenantScope: true }).lean();
      return [order?.shopperLanguage, order?.items[0]?.name];
    };
    same([await buy("?_lang=ur"), await buy("")], [["ur", "Silk scarf"], ["", "Silk scarf"]], "an order knows the language of its shopper");

    await noor.send("PUT", "/api/translations", { items: [{ source: "Mint green", text: "" }] });
    same((await list("kind=products")).map(({ source }) => source), ["Silk scarf", "Soft lawn for hot days.", "Mint green"], "an empty text takes a translation away");
    same(await TranslationModel.countDocuments({ storeId: noor.store._id }).setOptions({ skipTenantScope: true }), 2, "two are left");
  } finally {
    for (const { store } of shops) await removeTestStore(store);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
