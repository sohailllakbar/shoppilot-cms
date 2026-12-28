/**
 * The journal of a shop, over real HTTP: who may write, what a shopper reads, an article that waits for
 * its day, the products in it, what search engines hear, and that another shop sees nothing of it.
 * Works in its own temporary stores and removes them afterwards.
 *
 *   pnpm --filter @shoppilot/api run verify journal
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { ArticleModel } from "../models/article.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Card = { _id: string; title: string; slug: string; publishedAt: string | null; minutes: number; content?: string; status?: string };
type Listed = { articles: Card[]; topics: string[]; pagination: { total: number } };
type Full = { article: Card & { products: Array<{ name: string }> }; more: Card[] };

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const open = async (name: string) => {
    const store = await StoreModel.create({ name, slug: `${name.toLowerCase().replace(/ /g, "-")}-${stamp}`, status: "active" });
    const hire = async (staffTier: "owner" | "viewer") => {
      const user = await UserModel.create({ name: staffTier, email: `${staffTier}-${store.slug}@example.invalid`, password: `Journal-${stamp}`, role: "store_admin", staffTier, storeId: store._id });
      return signAuthToken({ userId: user.id, role: "store_admin", storeId: store.id });
    };
    const tokens = { owner: await hire("owner"), viewer: await hire("viewer") };
    const send = async <T>(method: string, path: string, body?: unknown, who: keyof typeof tokens | null = "owner") => {
      const response = await fetch(`${API_BASE_URL}${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...(who ? { Authorization: `Bearer ${tokens[who]}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: response.status, data: ((await response.json()) as { data?: T }).data as T };
    };
    return { store, send };
  };

  const shops: Array<Awaited<ReturnType<typeof open>>> = [];
  try {
    const noor = await open("Verify Journal");
    shops.push(noor);
    const other = await open("Verify No Journal");
    shops.push(other);

    const list = async (query = "", who: "owner" | null = null) => (await noor.send<Listed>("GET", `/api/articles${query}`, undefined, who)).data;
    const read = (slug: string) => noor.send<Full>("GET", `/api/articles/slug/${slug}`, undefined, null);
    const seo = async (path: string) => (await noor.send<{ page: { found: boolean; title: string; noindex: boolean; movedTo?: string; article?: { name: string } | null } }>("GET", `/api/seo/page?path=${path}`, undefined, null)).data.page;
    const titles = (cards: Card[]) => cards.map(({ title }) => title);

    same([(await list()).articles, (await seo("/journal")).noindex], [[], true], "a new shop has an empty journal, and search engines leave it out");

    const { category } = (await noor.send<{ category: { _id: string } }>("POST", "/api/categories", { name: "Lawn", slug: "lawn" })).data;
    const product = async (name: string) => (await noor.send<{ product: { _id: string } }>("POST", "/api/products", { name, slug: name.toLowerCase().replace(/ /g, "-"), sku: `${name[0]}-${stamp}`, category: category._id, price: 4000, stock: 4 })).data.product._id;
    const [mint, silk, gone] = [await product("Mint kurta"), await product("Silk scarf"), await product("Old shawl")];
    const wash = { title: "How to wash lawn", slug: "how-to-wash-lawn", excerpt: "It stays soft.", content: `Cold water.\n\n![A suit](https://a.test/b.jpg)\n\n${"word ".repeat(600)}`, topic: "Care", author: "Sana", products: [silk, gone, mint], status: "published" };

    same((await noor.send("POST", "/api/articles", wash, "viewer")).status, 403, "somebody who may only look cannot write");
    same((await noor.send("POST", "/api/articles", wash, null)).status, 401, "nor can a visitor");
    const made = await noor.send<Full>("POST", "/api/articles", wash);
    same([made.status, made.data.article.minutes, Boolean(made.data.article.publishedAt)], [201, 3, true], "the owner writes one, and it is out at once");
    same((await noor.send("POST", "/api/articles", wash)).status, 409, "two articles cannot have the same address");

    await noor.send("PATCH", `/api/products/${gone}`, { isActive: false });
    const shown = (await read("how-to-wash-lawn")).data;
    same(shown.article.products.map(({ name }) => name), ["Silk scarf", "Mint kurta"], "its products come in the order of the owner, without the one that is hidden");
    same([titles((await list()).articles), "content" in (await list()).articles[0]!], [["How to wash lawn"], false], "the list has its card, without the whole text");

    // A shop in Karachi: its day begins five hours before the one in London.
    await noor.send("PATCH", "/api/settings", { timezone: "Asia/Karachi" });
    const soon = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    const eid = await noor.send<Full>("POST", "/api/articles", { ...wash, title: "Gifts for Eid", slug: "gifts-for-eid", topic: "Gifts", products: [mint], publishedAt: soon });
    same(eid.data.article.publishedAt, new Date(new Date(`${soon}T00:00:00Z`).getTime() - 5 * 3_600_000).toISOString(), "the day it comes out begins at midnight of the shop");
    const about = async () => titles((await noor.send<{ articles: Card[] }>("GET", "/api/products/slug/mint-kurta", undefined, null)).data.articles);
    const sitemap = async () => JSON.stringify((await noor.send("GET", "/api/seo/sitemap", undefined, null)).data).match(/\/journal[a-z/-]*/g) ?? [];
    const waiting = await list();
    same([titles(waiting.articles), waiting.topics, (await read("gifts-for-eid")).status, await about(), (await seo("/journal/gifts-for-eid")).found], [["How to wash lawn"], ["Care"], 404, ["How to wash lawn"], false], "until then no shopper finds it anywhere");
    same(await sitemap(), ["/journal", "/journal/how-to-wash-lawn"], "and no search engine");
    same([(await list("", "owner")).pagination.total, titles((await list("?live=true", "owner")).articles)], [2, ["How to wash lawn"]], "the owner sees both, and can ask for what shoppers see");

    await noor.send("PATCH", `/api/articles/${eid.data.article._id}`, { publishedAt: "2026-01-05" });
    same([titles((await list()).articles), titles((await list("?topic=Gifts")).articles), await about()], [["How to wash lawn", "Gifts for Eid"], ["Gifts for Eid"], ["How to wash lawn", "Gifts for Eid"]], "when its day has come it is in the list, with its topic, and with its product");
    same(titles((await read("how-to-wash-lawn")).data.more), ["Gifts for Eid"], "and there is more to read");

    const page = await seo("/journal/how-to-wash-lawn");
    same([page.title.split(" | ")[0], page.article?.name, page.noindex], ["How to wash lawn", "How to wash lawn", false], "search engines hear what it is");
    same([(await seo("/blogs/news/how-to-wash-lawn")).movedTo, (await seo("/blog/how-to-wash-lawn")).movedTo], ["/journal/how-to-wash-lawn", "/journal/how-to-wash-lawn"], "links of an older shop lead to it");

    same([(await other.send<Listed>("GET", "/api/articles", undefined, null)).data.articles, (await other.send("GET", "/api/articles/slug/how-to-wash-lawn", undefined, null)).status, (await other.send("PATCH", `/api/articles/${made.data.article._id}`, { title: "Mine" })).status, (await other.send("DELETE", `/api/articles/${made.data.article._id}`)).status], [[], 404, 404, 404], "another shop sees none of it, and cannot change it");

    await noor.send("PATCH", `/api/articles/${made.data.article._id}`, { status: "draft" });
    same([titles((await list()).articles), (await read("how-to-wash-lawn")).status], [["Gifts for Eid"], 404], "a hidden article is gone at once");
    same((await noor.send("DELETE", `/api/articles/${made.data.article._id}`)).status, 200, "the owner deletes it");
    same(await ArticleModel.countDocuments({ storeId: noor.store._id }).setOptions({ skipTenantScope: true }), 1, "one is left");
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
