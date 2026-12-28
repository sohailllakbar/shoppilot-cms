import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import mongoose, { type Schema } from "mongoose";
import { beforeAll, describe, expect, it } from "vitest";

// MongoDB reads a field called "language" as the language of the search index, at any depth, and refuses
// to save the record when it does not know the value. No test without a real database would notice.

const folder = fileURLToPath(new URL(".", import.meta.url));
const files = readdirSync(folder).filter((name) => name.endsWith(".model.ts"));
beforeAll(async () => void (await Promise.all(files.map((name) => import(/* @vite-ignore */ new URL(name, import.meta.url).href)))), 60_000);

const fieldsOf = (schema: Schema, before = ""): string[] =>
  Object.entries(schema.paths).flatMap(([name, path]) => [`${before}${name}`, ...((path as { schema?: Schema }).schema ? fieldsOf((path as { schema?: Schema }).schema!, `${before}${name}.`) : [])]);

describe("records that can be searched", () => {
  it("have no field that the search index would take for its own", () => {
    const searched = Object.values(mongoose.models).filter((model) => model.schema.indexes().some(([fields]) => Object.values(fields).includes("text")));
    expect(searched.length).toBeGreaterThan(10);
    const wrong = searched.flatMap((model) => fieldsOf(model.schema).filter((name) => name.split(".").includes("language")).map((name) => `${model.modelName}.${name}`));
    expect(wrong).toEqual([]);
  });
});
