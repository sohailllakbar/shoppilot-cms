import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const colour = /(?<![\w[/-])(?:[\w-]+:)*(?:bg|text|border(?:-[trblxy])?|from|via|to|ring|shadow|divide|decoration|placeholder|fill|stroke|accent)-(?:black|white|[a-z]+-\d{2,3}|brand(?:-\w+)?|on-brand)\/(\d{1,3})(?![\d\]])/g;

// Tailwind knows see-through colours in steps of five. `from-black/68` is silently nothing: the shade
// behind the titles of the photo tiles was missing for that reason.
it.each(["apps/storefront/src", "apps/admin/app", "packages/shared/src"])("has no colour class in %s that Tailwind would ignore", (folder) => {
  const files = readdirSync(join(root, folder), { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file));
  const ignored = files.flatMap((file) => [...readFileSync(join(root, folder, file), "utf8").matchAll(colour)].filter((match) => Number(match[1]) % 5 !== 0 || Number(match[1]) > 100).map((match) => `${file}: ${match[0]}`));
  expect(files.length).toBeGreaterThan(20);
  expect(ignored).toEqual([]);
});
