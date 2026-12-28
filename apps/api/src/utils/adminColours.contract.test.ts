import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const admin = fileURLToPath(new URL("../../../admin/app/", import.meta.url));
const theme = readFileSync(join(admin, "theme.css"), "utf8");
type Colours = Record<string, number[]>;
const read = (start: string): Colours => {
  const block = theme.slice(theme.indexOf(start)).split("}")[0] ?? "";
  return Object.fromEntries([...block.matchAll(/--([\w-]+): (\d+ \d+ \d+);/g)].map(([, name = "", numbers = ""]) => [name, numbers.split(" ").map(Number)]));
};
const standard = read(":root,\n.own-colours".replaceAll("\n", theme.includes("\r\n") ? "\r\n" : "\n"));
const dresses: Array<[string, Colours]> = [["dark", { ...standard, ...read(":root {") }], ["light", { ...standard, ...read(':root[data-theme="light"] {') }]];

const light = (colour: number[]) => {
  const [red = 0, green = 0, blue = 0] = colour.map((part) => (part / 255 <= 0.03928 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
const contrast = (first: number[], second: number[]) => {
  const [high = 0, low = 0] = [light(first), light(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
};

describe("the dark and the light version of the admin", () => {
  it("gives every step of every colour its own number in both", () => {
    const steps = Object.keys(standard).filter((name) => /-\d+$/.test(name));
    expect(steps.length).toBe(6 * 11);
    const own = read(':root[data-theme="light"] {');
    expect(steps.filter((name) => !own[name])).toEqual([]);
  });

  it.each(dresses)("keeps words readable in the %s one", (_, colours) => {
    const words = ["strong", "zinc-100", "zinc-200", "zinc-300", "zinc-400", "zinc-500", "emerald-300", "emerald-400", "amber-200", "amber-300", "red-200", "red-300", "red-400", "sky-300"];
    const pairs = [...["zinc-950", "zinc-900", "admin-page"].flatMap((behind) => words.map((word) => [word, behind] as const)), ["zinc-950", "emerald-500"] as const];
    const tooWeak = pairs.map(([word, behind]) => [`${word} on ${behind}`, contrast(colours[word]!, colours[behind]!)] as const).filter(([, ratio]) => !(ratio >= 4.5));
    expect(tooWeak).toEqual([]);
    expect(contrast([255, 255, 255], colours["red-600"]!)).toBeGreaterThanOrEqual(4.5);
  });

  // The admin has only these colours. Another one, such as `text-rose-300`, is silently nothing.
  it("uses no colour that does not exist", () => {
    const files = readdirSync(admin, { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file));
    const used = /(?<![\w/-])(?:[\w-]+:)*(?:bg|text|border(?:-[trblxy])?|from|via|to|ring|ring-offset|shadow|divide|decoration|placeholder|fill|stroke|accent|outline)-([a-z]+)-(\d{2,3})(?!\d)/g;
    const unknown = files.flatMap((file) => [...readFileSync(join(admin, file), "utf8").matchAll(used)].filter(([, name, step]) => !standard[`${name}-${step}`]).map(([found]) => `${file}: ${found}`));
    expect(files.length).toBeGreaterThan(100);
    expect(unknown).toEqual([]);
  });
});
