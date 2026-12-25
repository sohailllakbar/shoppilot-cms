import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

/**
 * API_MATRIX.md and the Postman file have to hold every address of the API, and no address that is gone.
 * access.routes.txt is the list to compare with: its own test keeps that one equal to the running API.
 */
const root = new URL("../../../../", import.meta.url);
const read = (path: string, base: URL = root) => readFileSync(new URL(path, base), "utf8");

// The name of a value does not matter, and Postman fills in a real one.
const plain = (path: string) => path.split("?")[0]!.split("/").map((part) => (/^:|^\{\{/.test(part) ? "*" : part)).join("/");
const addresses = read("./access.routes.txt", new URL(import.meta.url)).trim().split(/\r?\n/).map((line) => {
  const [method, path] = line.split(/\s+/);
  return `${method} ${plain(path!)}`;
});

const same = (address: string, other: string) => {
  const [a, b] = [address.split("/"), other.split("/")];
  return a.length === b.length && a.every((part, index) => part === b[index] || part === "*");
};

type Folder = { item?: Folder[]; request?: { method: string; url: { raw: string } } };
const requests = (folder: Folder): string[] =>
  folder.request
    ? [`${folder.request.method} ${plain(folder.request.url.raw.replace("{{base_url}}", ""))}`]
    : (folder.item ?? []).flatMap(requests);

it("has every address in API_MATRIX.md", () => {
  const listed = [...read("API_MATRIX.md").matchAll(/^\|\s*(GET|POST|PATCH|PUT|DELETE)\s*\|\s*`([^`]+)`/gm)].map((row) => `${row[1]} ${plain(row[2]!)}`);
  expect(addresses.filter((address) => !listed.includes(address))).toEqual([]);
  expect(listed.filter((address) => !addresses.includes(address))).toEqual([]);
});

it("has a Postman request for every address", () => {
  const saved = requests(JSON.parse(read("postman/ShopPilot_CMS_API.postman_collection.json")) as Folder);
  // "/pages/home" is a try of "/pages/:pageKey", but "/orders/summary" is an address of its own.
  const matches = (request: string) => (addresses.includes(request) ? [request] : addresses.filter((address) => same(address, request)));
  const tried = new Set(saved.flatMap(matches));
  expect(addresses.filter((address) => !tried.has(address))).toEqual([]);
  expect(saved.filter((request) => !matches(request).length)).toEqual([]);
});
