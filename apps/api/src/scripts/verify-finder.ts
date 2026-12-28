/**
 * The questions that find the right product, over real HTTP: what the owner may save, what shoppers get
 * to see, and that only products that fit and are in stock come out.
 * Works in its own temporary store and removes it afterwards.
 *
 *   pnpm --filter @shoppilot/api run verify finder
 */
import type { Types } from "mongoose";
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

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Finder", slug: `verify-finder-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Owner", email: `verify-finder-${stamp}@example.invalid`, password: `Finder-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const by = { createdBy: owner._id, updatedBy: owner._id };
      const [serums, creams] = await CategoryModel.create([{ name: "Serums", slug: "serums", ...by }, { name: "Creams", slug: "creams", ...by }]);
      const skin = (...value: string[]) => ({ id: "skin-type", key: "skin-type", label: "Skin type", type: "multiSelect" as const, value, showOnStorefront: true });
      const helps = (...value: string[]) => ({ id: "helps-with", key: "helps-with", label: "Helps with", type: "multiSelect" as const, value, showOnStorefront: true });
      const product = (name: string, category: Types.ObjectId, price: number, stock: number, ...attributes: Array<ReturnType<typeof skin>>) => ({ name, slug: name.toLowerCase(), category, price, stock, sku: `${name}-${stamp}`, attributes, isFeatured: name === "Glow", ...by });
      const [glow] = await ProductModel.create([
        product("Glow", serums!._id, 2500, 5, skin("All skin types"), helps("Dull skin")),
        product("Mat", creams!._id, 1500, 5, skin("Oily"), helps("Shine")),
        product("Rich", creams!._id, 1800, 5, skin("Dry", "Normal"), helps("Dryness")),
        product("Gone", creams!._id, 900, 0, skin("Dry"), helps("Dull skin"))
      ]);
      const ownerToken = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
      const send = async <T>(method: string, path: string, body?: unknown, token?: string) => {
        const response = await fetch(`${API_BASE_URL}${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
        const answer = (await response.json()) as { message?: string; data?: T };
        return { status: response.status, data: answer.data as T, text: JSON.stringify(answer) };
      };
      const save = (body: object) => send<{ finder: { steps: unknown[] } }>("PUT", "/api/finder", body, ownerToken);
      type Found = { found: Array<{ label: string; reasons: string[]; product: { name: string } }> };
      const find = async (answers: string) => (await send<Found>("GET", `/api/finder/products?answers=${answers}`)).data.found.map(({ label, reasons, product: { name } }) => [label, name, ...reasons].filter(Boolean).join(" "));

      const fact = (key: string, value: string) => ({ by: "fact", key, value });
      const questions = [
        { text: "How does your skin feel?", isMany: false, answers: [{ label: "Tight", fits: [fact("skin-type", "Dry")] }, { label: "Shiny", fits: [fact("skin-type", "Oily")] }] },
        { text: "What bothers you?", isMany: true, answers: [{ label: "Dull", fits: [fact("helps-with", "Dull skin")] }, { label: "Dry", fits: [fact("helps-with", "Dryness")] }] },
        { text: "How much?", isMany: false, answers: [{ label: "Up to 2,000", fits: [{ by: "price", value: "2000" }] }, { label: "Any", fits: [] }] }
      ];
      same([(await send<{ finder: unknown }>("GET", "/api/finder")).data.finder, (await send("GET", "/api/finder/products")).status], [null, 404], "a shop without questions has none");
      const refused = await Promise.all([{ title: "x", questions: [] }, { title: "x", questions: [{ text: "?", isMany: false, answers: [{ label: "one", fits: [] }] }] }, { title: "x", questions, result: "routine", steps: [] }, { title: "x", questions, result: "routine", steps: [{ label: "Clean", category: "64b0000000000000000000ff" }] }].map(save));
      same(refused.map(({ status }) => status), [400, 400, 400, 400], "no questions, one answer, or a routine without a real step is refused");
      same((await send("PUT", "/api/finder", { title: "x", questions })).status, 401, "a shopper cannot change them");

      same((await save({ title: "Find your cream", questions })).status, 200, "the owner saves three questions");
      const shown = await send<{ finder: { questions: unknown[] } }>("GET", "/api/finder");
      same([shown.data.finder.questions.length, shown.text.includes("skin-type")], [3, false], "shoppers see the questions, not what is behind them");
      same(await find("0.0"), ["Glow Dry", "Rich Dry"], "for dry skin: nothing for oily skin, and nothing that is sold out");
      same(await find("0.0_1.0-1"), ["Glow Dry Dull skin", "Rich Dry Dryness"], "two answers to one question are both looked at");
      same(await find("0.0_1.0_2.0"), ["Rich Dry"], "the price is always kept");
      same(await find("0.1_2.0"), ["Mat Oily"], "other answers, another cream");

      const { data: routine } = await save({ title: "Find your routine", questions, result: "routine", steps: [{ label: "Treat", category: serums!.id }, { label: "Protect", category: creams!.id }] });
      same([routine.finder.steps.length, await find("0.0_1.0")], [2, ["Treat Glow Dry Dull skin", "Protect Rich Dry"]], "a routine has the best product for each step, in order");
      // Through the API, as an owner does it: the answers that shoppers share for a minute have to be fresh at once.
      same((await send("PATCH", `/api/products/${glow!.id}`, { stock: 0 }, ownerToken)).status, 200, "a product sells out");
      same(await find("0.0_1.0"), ["Protect Rich Dry"], "a step whose product is sold out is left out");

      await save({ title: "Find your routine", questions, isActive: false });
      const hidden = await send<{ finder: { title: string } | null }>("GET", "/api/finder/edit", undefined, ownerToken);
      same([(await send<{ finder: unknown }>("GET", "/api/finder")).data.finder, hidden.data.finder?.title], [null, "Find your routine"], "hidden questions are only for the team");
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
