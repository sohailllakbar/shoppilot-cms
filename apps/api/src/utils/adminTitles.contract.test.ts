import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const app = fileURLToPath(new URL("../../../admin/app/", import.meta.url));
const links = [...readFileSync(join(app, "components/adminMenu.ts"), "utf8").matchAll(/\{ label: "([^"]+)", href: "([^"]+)"/g)].map(([, label, href]) => [label!, href!] as const);

// Somebody who chooses "Stock" in the menu should arrive at a page that says "Stock".
// The dashboard says hello instead.
it.each(links.filter(([, href]) => href !== "/dashboard"))('the page behind "%s" has the same name', (label, href) => {
  const folder = join(app, href);
  const code = readdirSync(folder).filter((file) => file.endsWith(".tsx")).map((file) => readFileSync(join(folder, file), "utf8")).join("\n");
  const name = label.replace(/[().]/g, "\\$&");
  expect(code).toMatch(new RegExp(`<h1[^>]*>\\s*${name}\\s*</h1>|<(?:PageHead|FormPage)\\s+title="${name}"`));
});

it("finds the whole menu", () => expect(links.length).toBeGreaterThan(25));
