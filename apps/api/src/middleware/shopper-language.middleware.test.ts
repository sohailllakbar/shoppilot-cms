import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getTenantContext, tenantContextStorage } from "../context/tenant-context.js";
import { TranslationModel } from "../models/translation.model.js";
import { textKey } from "../utils/shop-texts.js";
import { shopperLanguage } from "./shopper-language.middleware.js";

let server: Server | undefined;
afterEach(() => {
  server?.close();
  vi.restoreAllMocks();
});

const written: Record<string, string> = { "Lawn suit": "لان سوٹ", Mint: "پودینہ سبز" };

const start = async ({ storeId = "s1", fails = false }: { storeId?: string | null; fails?: boolean } = {}) => {
  const asked: Array<{ language: string; key: { $in: string[] } }> = [];
  vi.spyOn(TranslationModel, "find").mockImplementation(((filter: (typeof asked)[number]) => {
    asked.push(filter);
    const found = Object.entries(written).filter(([source]) => filter.key.$in.includes(textKey(source))).map(([source, text]) => ({ source, text }));
    return { select: () => ({ lean: () => (fails ? Promise.reject(new Error("no database")) : Promise.resolve(filter.language === "ur" ? found : [])) }) };
  }) as never);
  const app = express();
  app.use((_req, _res, next) => tenantContextStorage.run({ storeId, role: null, userId: null, isPlatformAdmin: false }, next));
  app.use(shopperLanguage);
  app.all("/product", (req, res) => void res.json({ success: true, data: { name: "Lawn suit", colors: ["Mint"], slug: "lawn-suit", asked: Object.keys(req.query), language: getTenantContext()?.language ?? null } }));
  app.get("/missing", (_req, res) => void res.status(404).json({ success: false, message: "Lawn suit", data: { name: "Lawn suit" } }));
  const running = app.listen(0);
  server = running;
  await new Promise<void>((resolve) => (running.listening ? resolve() : running.once("listening", resolve)));
  const ask = async (path: string, method = "GET") => (await (await fetch(`http://localhost:${(running.address() as AddressInfo).port}${path}`, { method })).json()) as { data: Record<string, unknown>; words?: Record<string, string> };
  return { ask, asked };
};

describe("answers for a shopper who reads the second language", () => {
  it("bring the owner's translations along, and keep the first language in the data", async () => {
    const { ask, asked } = await start();
    const answer = await ask("/product?_lang=ur&page=1");
    expect(answer.words).toEqual(written);
    // The page of the shop needs both, and no other part of the API has to know the language's own parameter.
    expect(answer.data).toMatchObject({ name: "Lawn suit", asked: ["page"], language: "ur" });
    expect(asked[0]!.key.$in).toEqual(expect.arrayContaining(["Lawn suit", "Mint"].map(textKey)));
    expect((await ask("/product?_lang=ur", "POST")).words).toEqual(written);
  });

  it("are the usual ones without a language, with an unknown one, and for a refusal", async () => {
    const { ask, asked } = await start();
    for (const path of ["/product", "/product?_lang=xx", "/product?_lang=ur&_lang=ar", "/missing?_lang=ur"]) expect(await ask(path)).not.toHaveProperty("words");
    expect(asked).toEqual([]);
    expect(await ask("/product?_lang=ar")).not.toHaveProperty("words");
  });

  it("come in the first language when the translations cannot be read, or the shop is not known", async () => {
    const broken = await start({ fails: true });
    expect((await broken.ask("/product?_lang=ur")).data.name).toBe("Lawn suit");
    server?.close();
    const nobody = await start({ storeId: null });
    expect((await nobody.ask("/product?_lang=ur")).data.name).toBe("Lawn suit");
    expect(nobody.asked).toEqual([]);
  });
});
