import { readdirSync } from "node:fs";
import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";
import { lifeOfShop, neverCopied, shopItself } from "./shopCopy.service.js";
import { tenantScopedModels } from "./tenant-data.registry.js";

const listed = tenantScopedModels.map(({ modelName }) => modelName).sort();

describe("the list of everything that belongs to a shop", () => {
  it("knows every kind of data, so that deleting a shop leaves nothing behind", async () => {
    const folder = new URL("../models/", import.meta.url);
    await Promise.all(readdirSync(folder).filter((file) => file.endsWith(".model.ts")).map((file) => import(`../models/${file.replace(".ts", ".js")}`)));
    const ofShops = mongoose.modelNames().filter((name) => (mongoose.model(name).schema as unknown as { plugins: Array<{ fn: unknown }> }).plugins.some(({ fn }) => fn === tenantScopePlugin));
    expect(listed).toEqual(ofShops.sort());
  });

  // A new kind of data: does somebody need it who opens the same shop for another client? See shopCopy.service.ts.
  it("says for each kind where it goes in a copy", () => {
    expect([...shopItself, ...lifeOfShop, ...neverCopied].sort()).toEqual(listed);
  });
});
