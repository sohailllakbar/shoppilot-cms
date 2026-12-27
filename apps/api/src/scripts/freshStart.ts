/**
 * Does what docs/GOING_LIVE.md tells a new person to do, with an empty database: makes the platform
 * admin, starts the three built apps with their own start commands, makes a store with an owner and a
 * product, and buys that product. Run `pnpm build` first. GitHub runs this on every pull request.
 *
 *   pnpm --filter @shoppilot/api run fresh-start
 *
 * It leaves its store behind, so it refuses to touch a database that already has one.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { request } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { publicLogin } from "../config/public-login.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";

const apps = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const ports = { api: 4310, storefront: 4311, admin: 4312 };
const apiUrl = `http://localhost:${ports.api}`;
const slug = "first-store";
const admin = { email: "platform@example.com", password: randomBytes(12).toString("hex") };
const ownerEmail = "owner@example.com";
const started: ChildProcess[] = [];

const check = (isRight: boolean, message: string) => {
  if (!isRight) throw new Error(`FAILED: ${message}`);
  console.log(`PASSED: ${message}`);
};

const runNode = (folder: string, args: string[], environment: Record<string, string>) =>
  spawn(process.execPath, args, { cwd: join(apps, folder), env: { ...process.env, NODE_ENV: "production", ...environment }, stdio: ["ignore", "inherit", "inherit"] });

/** Starts an app with the start command from its own package.json. */
const start = (app: keyof typeof ports, environment: Record<string, string> = {}) => {
  const { scripts } = JSON.parse(readFileSync(join(apps, app, "package.json"), "utf8")) as { scripts: { start: string } };
  const [program, ...args] = scripts.start.split(" ");
  if (program !== "node") throw new Error(`The start command of ${app} does not begin with "node"`);
  started.push(runNode(app, args, { PORT: String(ports[app]), ...environment }));
};

/** fetch cannot say which store address was typed, and *.localhost does not open on every computer. */
const open = (port: number, path: string, host = "localhost") =>
  new Promise<{ status: number; text: string }>((resolve, reject) => {
    const asked = request({ host: "localhost", port, path, headers: { Host: `${host}:${port}` } }, (answer) => {
      let text = "";
      answer.setEncoding("utf8").on("data", (part: string) => (text += part)).on("end", () => resolve({ status: answer.statusCode ?? 0, text }));
    });
    asked.on("error", reject).setTimeout(20_000, () => asked.destroy(new Error(`${path} took too long`))).end();
  });

const waitFor = async (name: string, port: number, path: string) => {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const status = await open(port, path).then((answer) => answer.status, () => 0);
    if (status === 200) return console.log(`PASSED: the ${name} starts with its own start command`);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`FAILED: the ${name} did not start within 30 seconds`);
};

const send = async <T>(path: string, body: unknown, token?: string, method = "POST") => {
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json", "x-store-slug": slug, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const answer = (await response.json()) as { message?: string; data: T };
  if (!response.ok) throw new Error(`FAILED: ${path} answered ${response.status}: ${answer.message ?? ""}`);
  return answer.data;
};

const makeAdmin = (password: string) =>
  new Promise<number | null>((resolve) => {
    const { scripts } = JSON.parse(readFileSync(join(apps, "api/package.json"), "utf8")) as { scripts: Record<string, string> };
    const file = scripts["create-admin"]!.replace(/^tsx /, "");
    runNode("api", ["--import", "tsx", file], { PLATFORM_ADMIN_EMAIL: admin.email, PLATFORM_ADMIN_PASSWORD: password }).on("close", resolve);
  });

const run = async () => {
  await connectDatabase();
  const [stores, people] = await Promise.all([StoreModel.estimatedDocumentCount(), UserModel.estimatedDocumentCount()]);
  if (stores || people) throw new Error("This check needs an empty database, and this one is in use. Nothing was changed.");

  await UserModel.create({ name: "Old Admin", ...publicLogin, role: "platform_admin", storeId: null });
  check((await makeAdmin("short")) === 1, "a short password is refused");
  check((await makeAdmin(admin.password)) === 0, "create-admin makes the platform admin");

  start("api");
  start("storefront", { API_URL: apiUrl });
  start("admin");
  await Promise.all([waitFor("API", ports.api, "/health"), waitFor("store", ports.storefront, "/robots.txt"), waitFor("admin", ports.admin, "/login")]);

  const [oldAdmin, oldLogin] = await Promise.all([UserModel.findOne({ email: publicLogin.email }).setOptions({ skipTenantScope: true }), send("/api/auth/login", publicLogin).then(() => true, () => false)]);
  check(oldAdmin?.isActive === false && !oldLogin, "the old admin with the public password is switched off");

  const platform = await send<{ token: string }>("/api/auth/login", admin);
  const { owner } = await send<{ owner: { email: string; password: string } }>(
    "/api/stores/open",
    { type: "clothes", look: "magazine", primaryColor: "#5a1a2b", secondaryColor: "#a9824a", name: "First Store", slug, country: "Pakistan", owner: { name: "First Owner", email: ownerEmail } },
    platform.token
  );
  const { token } = await send<{ token: string }>("/api/auth/login", { email: owner.email, password: owner.password });
  const me = (await (await fetch(`${apiUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })).json()) as { data: { user: { storeSlug: string } } };
  check(me.data.user.storeSlug === slug, "the platform admin opens a new shop, and its owner signs in");

  const full = await open(ports.storefront, "/products", `${slug}.localhost`);
  check(full.text.includes("Green Suede Brogues"), "the new shop is full of sample products");

  const { category } = await send<{ category: { _id: string } }>("/api/categories", { name: "Dresses", slug: "dresses" }, token);
  const { product } = await send<{ product: { _id: string } }>(
    "/api/products",
    { name: "First Lawn Dress", slug: "first-lawn-dress", description: "A light dress for summer.", price: 2500, stock: 3, sku: "FIRST-1", category: category._id },
    token
  );
  const early = await send("/api/settings", { isStoreActive: true }, token, "PATCH").then(() => "", (error: Error) => error.message);
  const { removed } = await send<{ removed: number }>("/api/products/samples", null, token, "DELETE");
  await send("/api/settings", { isStoreActive: true }, token, "PATCH");
  check(early.includes("sample products") && removed > 10, "the owner takes the samples away, and only then takes orders");

  const shop = `${slug}.localhost`;
  const [home, list, page, wrong, sitemap] = await Promise.all(["/", "/products", "/products/first-lawn-dress", "/products/no-such-dress", "/sitemap.xml"].map((path) => open(ports.storefront, path, shop)));
  check(home!.status === 200 && home!.text.includes("First Store"), "the home page opens with the store's name");
  check(list!.text.includes("First Lawn Dress") && !list!.text.includes("Green Suede Brogues"), "the product is in the store, and no sample is left");
  check(page!.status === 200 && /<title>[^<]*First Lawn Dress/.test(page!.text), "the product page has its own title");
  check(wrong!.status === 404, "a product that does not exist is a 404");
  check(sitemap!.text.includes("/products/first-lawn-dress"), "search engines find the product");

  const bag = await send<{ guestToken: string }>("/api/cart", { product: product._id, quantity: 1 });
  const { order } = await send<{ order: { _id: string; totalAmount: number } }>(
    "/api/checkout",
    { customerName: "First Shopper", customerEmail: "shopper@example.com", customerPhone: "03000000000", shippingAddress: "House 1, Street 1", city: "Lahore", paymentMethod: "cash_on_delivery" },
    bag.guestToken
  );
  check(order.totalAmount >= 2500, "a visitor buys it without an account");

  const seen = await send<{ order: { customerName: string } }>(`/api/orders/${order._id}`, null, token, "GET");
  const moved = await send<{ order: { status: string } }>(`/api/orders/${order._id}/status`, { status: "confirmed" }, token, "PATCH");
  const left = await send<{ product: { stock: number } }>("/api/products/slug/first-lawn-dress", null, undefined, "GET");
  check(seen.order.customerName === "First Shopper" && moved.order.status === "confirmed", "the owner sees the order and confirms it");
  check(left.product.stock === 2, "one piece less is for sale");
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    started.forEach((app) => app.kill());
    await disconnectDatabase();
  });
