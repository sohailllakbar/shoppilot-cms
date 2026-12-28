/**
 * A busy day: hundreds of pretend shoppers in one big shop at the same time, and many of them want the
 * last pieces. Measures how long they wait, and proves that nothing is sold twice. Run `pnpm build` first.
 *
 *   pnpm --filter @shoppilot/api run busy-day               100, 300 and 600 people, 20 seconds each
 *   pnpm --filter @shoppilot/api run busy-day 200,800 30    other numbers, 30 seconds each
 *
 * It only works with a database on the same computer, so it can never run into a real shop. GitHub runs it
 * with an empty one. What it found, and what that means for a real server, is in docs/BUSY_DAYS.md.
 */
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { appendFileSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { Agent } from "node:http";
import { cpus, tmpdir, totalmem } from "node:os";
import { dirname, join } from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { Types } from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { env } from "../config/env.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { GiftCardModel } from "../models/giftCard.model.js";
import { NotificationModel } from "../models/notification.model.js";
import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { ask, crowd, fillBag, kinds, newVisitor, placeOrder, readPage, sleep, slowestOf, waitsOf, type Answered, type Piece } from "./busyDayShoppers.js";
import { makeDemoShop, removeDemoShop } from "./demoShop.js";

const apps = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const ports = { api: 4320, store: 4321, frontOfApi: 4330, frontOfStore: 4331 };
/** Where the shoppers go. Changes when there is a front server. */
const place = { apiPort: ports.api, storePort: ports.store, slug: "busy-day" };
const [crowds = "100,300,600", seconds = "20"] = process.argv.slice(2);
const size = { products: 500, orders: 5000 };
/** Half of what a page may take, so that a slow phone network still fits into it. */
const mostMayWaitMs = 1000;
const judgedCrowd = 300;

const started: Record<string, ChildProcess> = {};
const lines: string[] = [];
const say = (line = "") => {
  console.log(line);
  lines.push(line);
};
const problems: string[] = [];
const check = (isRight: boolean, message: string) => {
  say(`- ${isRight ? "PASSED" : "**FAILED**"}: ${message}`);
  if (!isRight) problems.push(message);
};

const start = (name: string, folder: string, args: string[], environment: Record<string, string>) => {
  started[name] = spawn(process.execPath, args, { cwd: join(apps, folder), env: { ...process.env, NODE_ENV: "production", ...environment }, stdio: ["ignore", "ignore", "inherit"] });
};
const waitFor = async (port: number, path: string) => {
  const agent = new Agent();
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if ((await ask(agent, { port, path })).status === 200) return;
    await sleep(500);
  }
  throw new Error(`FAILED: nothing answers on port ${port}. Did you run "pnpm build"?`);
};

/**
 * Every real shop has a front server that speaks https with the shoppers and keeps a few lines open to ours.
 * GitHub's computers have nginx. Without it the shoppers go straight to our servers.
 */
const startFront = async () => {
  try {
    execFileSync("nginx", ["-v"], { stdio: "ignore" });
  } catch {
    return false;
  }
  const folder = mkdtempSync(join(tmpdir(), "busy-day-"));
  const server = (name: string, from: number, to: number) => `
  upstream ${name} { server 127.0.0.1:${to}; keepalive 64; }
  server { listen ${from} backlog=4096; location / { proxy_pass http://${name}; proxy_http_version 1.1; proxy_set_header Connection ""; proxy_set_header Host $http_host; } }`;
  const temporary = ["client_body", "proxy", "fastcgi", "uwsgi", "scgi"].map((kind) => `${kind}_temp_path ${folder}/${kind};`).join(" ");
  writeFileSync(join(folder, "nginx.conf"), `daemon off; pid ${folder}/pid; error_log stderr error; worker_processes 2; worker_rlimit_nofile 16384;
events { worker_connections 8192; }
http { access_log off; keepalive_timeout 65; ${temporary}${server("api", ports.frontOfApi, ports.api)}${server("store", ports.frontOfStore, ports.store)}
}
`);
  started.front = spawn("nginx", ["-c", join(folder, "nginx.conf"), "-p", folder, "-e", "stderr"], { stdio: ["ignore", "ignore", "inherit"] });
  await Promise.all([waitFor(ports.frontOfApi, "/health"), waitFor(ports.frontOfStore, "/robots.txt")]);
  Object.assign(place, { apiPort: ports.frontOfApi, storePort: ports.frontOfStore });
  return true;
};

const profileFolder = mkdtempSync(join(tmpdir(), "busy-profile-"));
type Profile = { nodes: Array<{ id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }>; samples: number[]; timeDeltas: number[] };
/** What the API was busy with, from Node's own record of it. */
const sayWhatTookTime = async () => {
  const api = started.api!;
  await new Promise((resolve) => {
    api.once("exit", resolve);
    api.kill("SIGTERM");
    setTimeout(resolve, 15_000);
  });
  const file = readdirSync(profileFolder).find((name) => name.endsWith(".cpuprofile"));
  if (!file) return say("\nNo record of the API's work was written.");
  const { nodes, samples, timeDeltas } = JSON.parse(readFileSync(join(profileFolder, file), "utf8")) as Profile;
  const own = new Map<number, number>();
  samples.forEach((id, index) => own.set(id, (own.get(id) ?? 0) + (timeDeltas[index] ?? 0)));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const nameOf = ({ callFrame: { functionName, url, lineNumber } }: Profile["nodes"][number]) => `${functionName || "(no name)"} ${url.replace(/^.*node_modules\/(\.pnpm\/[^/]+\/node_modules\/)?/, "").replace(/^.*\/dist\//, "OURS ")}:${lineNumber + 1}`;
  const alone = new Map<string, number>();
  const withAll = new Map<string, number>();
  const walk = (id: number, above: Set<string>): number => {
    const node = byId.get(id)!;
    const name = nameOf(node);
    const isFirst = !above.has(name);
    if (isFirst) above.add(name);
    const mine = own.get(id) ?? 0;
    const total = mine + (node.children ?? []).reduce((sum, child) => sum + walk(child, above), 0);
    if (isFirst) {
      above.delete(name);
      withAll.set(name, (withAll.get(name) ?? 0) + total);
    }
    alone.set(name, (alone.get(name) ?? 0) + mine);
    return total;
  };
  walk(nodes[0]!.id, new Set());
  const idle = alone.get("(idle) :0") ?? 0;
  const all = [...alone.values()].reduce((sum, each) => sum + each, 0) - idle;
  const top = (map: Map<string, number>, count: number) => [...map].filter(([name]) => !/^\((idle|root)\)/.test(name)).sort((a, b) => b[1] - a[1]).slice(0, count).map(([name, time]) => `${((time / all) * 100).toFixed(1)}% ${name}`).join("\n");
  say(`\n### What the API did\n\n${Math.round(all / 1e6)} seconds of work.\n\nAlone:\n${top(alone, 45)}\n\nWith everything it called:\n${top(withAll, 90)}`);
};

/** Copies what the sample shop has until it is as big as a real one, with full shelves. */
const makeBig = async () => {
  const [products, orders] = await Promise.all([ProductModel.find({ isActive: true }).lean(), OrderModel.find().lean()]);
  const filled = products.map((product) => ({ ...product, stock: 100_000, variants: product.variants?.map((variant) => ({ ...variant, stock: 10_000 })) }));
  await Promise.all(filled.map(({ _id, stock, variants }) => ProductModel.collection.updateOne({ _id }, { $set: { stock, variants } })));
  const copies = Array.from({ length: Math.max(0, size.products - products.length) }, (_, index) => {
    const product = filled[index % filled.length]!;
    return { ...product, _id: new Types.ObjectId(), name: `${product.name} ${index + 1}`, slug: `${product.slug}-${index + 1}`, sku: `${product.sku}-${index + 1}` };
  });
  const day = 24 * 60 * 60 * 1000;
  const oldOrders = Array.from({ length: Math.max(0, size.orders - orders.length) }, (_, index) => {
    const createdAt = new Date(Date.now() - (index % 365) * day - 60_000);
    return { ...orders[index % orders.length]!, _id: new Types.ObjectId(), customerEmail: `old-${index % 2000}@example.com`, createdAt, updatedAt: createdAt };
  });
  await ProductModel.collection.insertMany(copies as never[]);
  await OrderModel.collection.insertMany(oldOrders as never[]);
};

type Refusals = Map<string, number>;
/** Everybody presses "Place order" in the same moment. Their bags were filled before. */
const rush = async (people: number, piece: Piece, more: Record<string, unknown> = {}) => {
  const agents = Array.from({ length: people }, () => new Agent({ keepAlive: true }));
  const bags: Array<Awaited<ReturnType<typeof fillBag>>> = [];
  for (let at = 0; at < people; at += 50) bags.push(...(await Promise.all(agents.slice(at, at + 50).map((agent) => fillBag(agent, place, newVisitor(), piece)))));
  if (bags.some(({ answer }) => answer.status >= 300)) throw new Error(`FAILED: a bag could not be filled: ${bags.find(({ answer }) => answer.status >= 300)!.answer.text}`);
  const answers = await Promise.all(bags.map(({ headers }, index) => placeOrder(agents[index]!, place, headers, more)));
  agents.forEach((agent) => agent.destroy());
  const refusals: Refusals = new Map();
  for (const { status, text } of answers) if (status !== 201) refusals.set(`${status} ${messageIn(text)}`, (refusals.get(`${status} ${messageIn(text)}`) ?? 0) + 1);
  return { bought: answers.filter(({ status }) => status === 201).length, refusals, waits: waitsOf(answers.map(({ ms }) => ms)), slowest: Math.round(Math.max(...answers.map(({ ms }) => ms))) };
};
const messageIn = (text: string) => {
  try {
    return (JSON.parse(text) as { message?: string }).message ?? "";
  } catch {
    return "";
  }
};
const whyOf = (refusals: Refusals) => [...refusals].map(([why, count]) => `${count} × "${why}"`).join(", ") || "nobody";

/** Seconds of work a program has done so far. Null where the computer cannot say it. */
const workOf = (program: string[]) => {
  try {
    return execFileSync("ps", [...program, "-o", "cputimes="], { encoding: "utf8" }).trim().split(/\s+/).reduce((sum, each) => sum + Number(each), 0);
  } catch {
    return null;
  }
};
const workNow = () => ({ store: workOf(["-p", String(started.store!.pid)]), api: workOf(["-p", String(started.api!.pid)]), database: workOf(["-C", "mongod"]), shoppers: process.cpuUsage().user / 1e6 + process.cpuUsage().system / 1e6 });

const piecesLeft = async () => (await ProductModel.aggregate<{ left: number }>([{ $match: { slug: { $not: /^rush-/ } } }, { $group: { _id: null, left: { $sum: "$stock" } } }]))[0]!.left;

const races = async (ownerId: string) => {
  const by = { createdBy: ownerId, updatedBy: ownerId };
  const category = (await CategoryModel.findOne().lean())!._id;
  const make = async (slug: string, stock: number, more: object = {}) => {
    const product = await ProductModel.create({ name: slug, slug, sku: slug, category, price: 1000, stock, ...more, ...by });
    return { product: product.id as string, slug };
  };
  const leftOf = async (slug: string) => (await ProductModel.findOne({ slug }).lean())!;
  const soldOf = async (slug: string) => {
    const orders = await OrderModel.find({ "items.name": slug }).lean();
    return { pieces: orders.reduce((sum, order) => sum + order.items.reduce((pieces, item) => pieces + item.quantity, 0), 0), orders };
  };

  say("\n### Everybody wants the same thing at the same moment\n");
  const dress = await make("rush-dress", 40);
  const first = await rush(300, dress);
  const sold = await soldOf(dress.slug);
  check(first.bought === 40 && sold.pieces === 40 && (await leftOf(dress.slug)).stock === 0, `300 people order the last 40 pieces: ${first.bought} get one, ${(await leftOf(dress.slug)).stock} are left. The last answer came after ${first.slowest} ms`);
  say(`  - The others read: ${whyOf(first.refusals)}`);

  const option = { optionId: "size", optionLabel: "Size", valueId: "m", valueLabel: "Medium" };
  const large = { optionId: "size", optionLabel: "Size", valueId: "l", valueLabel: "Large" };
  const shoe = { ...(await make("rush-shoe", 60, { variants: [{ id: "shoe-m", title: "Medium", optionSignature: "size:m", optionValues: [option], stock: 10 }, { id: "shoe-l", title: "Large", optionSignature: "size:l", optionValues: [large], stock: 50 }] })), selectedVariantId: "shoe-m", selectedOptions: [option] };
  const second = await rush(100, shoe);
  const shoes = await leftOf(shoe.slug);
  check(second.bought === 10 && shoes.stock === 50 && shoes.variants!.map(({ stock }) => stock).join() === "0,50", `100 people order the last 10 of one size: ${second.bought} get one, and the other size still has all of its ${shoes.variants![1]!.stock}`);
  say(`  - The others read: ${whyOf(second.refusals)}`);

  const lamp = await make("rush-lamp", 1000);
  await CouponModel.create({ code: "FIRST25", title: "For the first 25", discountType: "fixed", discountValue: 100, usageLimit: 25, ...by });
  const third = await rush(100, lamp, { couponCode: "FIRST25" });
  const used = (await CouponModel.findOne({ code: "FIRST25" }).lean())!.usedCount;
  check(third.bought === 25 && used === 25 && (await OrderModel.countDocuments({ couponCode: "FIRST25" })) === 25, `100 people use a code that is for 25: ${third.bought} orders have it, and it counts ${used}`);
  say(`  - The others read: ${whyOf(third.refusals)}`);

  // Delivery is free in this shop from 5,000 on, so one piece costs 1,000 and 250 for the parcel.
  const code = "GC-2345-6789-ABCD";
  const card = await GiftCardModel.create({ code, end: "ABCD", amount: 5000, left: 5000, kind: "sold", moves: [{ at: new Date(), kind: "start", amount: 5000, note: "", by: "" }], createdBy: ownerId });
  const fourth = await rush(40, lamp, { giftCodes: [code], expectedToPay: 0 });
  const paid = await OrderModel.find({ "credits.0": { $exists: true } }).lean();
  const spent = paid.reduce((sum, order) => sum + (order.credits ?? []).reduce((all, { amount }) => all + amount, 0), 0);
  const left = (await GiftCardModel.findById(card._id).lean())!.left;
  check(fourth.bought === 4 && spent + left === 5000 && left === 0, `40 people pay with the same gift card of 5,000, each for 1,250: ${fourth.bought} can, together ${spent}, and ${left} is left on it`);
  say(`  - The others read: ${whyOf(fourth.refusals)}`);
};

const run = async () => {
  if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(env.mongodbUri)) throw new Error("This makes a very big shop and hundreds of orders. It only works with a database on this computer (127.0.0.1). Nothing was changed.");
  const people = crowds.split(",").map(Number);
  if (people.some((count) => !Number.isInteger(count) || count < 1 || count > 5000) || !(Number(seconds) >= 5)) throw new Error('Write it like this: busy-day 100,300 20');

  await connectDatabase();
  await removeDemoShop(place.slug);
  const owner = await makeDemoShop(place.slug, "Busy Day");
  const store = (await StoreModel.findOne({ slug: place.slug }))!;

  await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
    await makeBig();
    start("api", "api", ["--cpu-prof", `--cpu-prof-dir=${profileFolder}`, "dist/server.js"], { PORT: String(ports.api), TRUST_PROXY: "1", STOREFRONT_URL: `http://{slug}.localhost:${ports.store}` });
    start("store", "storefront", ["build/main.mjs"], { PORT: String(ports.store), API_URL: `http://localhost:${ports.api}` });
    await Promise.all([waitFor(ports.api, "/health"), waitFor(ports.store, "/robots.txt")]);
    const hasFront = await startFront();

    const signedIn = await ask(new Agent(), { port: place.apiPort, path: "/api/auth/login", method: "POST", body: { email: owner.email, password: owner.password }, read: true });
    const { token, user } = (JSON.parse(signedIn.text) as { data: { token: string; user: { id: string } } }).data;
    const asOwner = { Authorization: `Bearer ${token}` };

    say(`# A busy day\n`);
    say(`${size.products} products and ${size.orders} old orders. ${hasFront ? "nginx stands in front, as on a real server." : "There is no front server here, so opening the lines takes longer than in real life."} The API, the store's web server, the database and all shoppers share one computer: ${cpus().length} × ${cpus()[0]?.model.trim()}, ${Math.round(totalmem() / 1024 ** 3)} GB.`);
    await races(user.id);

    const products = await ProductModel.find({ slug: { $not: /^rush-/ } }).select("slug variants stock").lean();
    const pieces = products.map(({ _id, slug, variants }): Piece => ({ product: String(_id), slug, ...(variants?.length ? { selectedVariantId: variants[0]!.id, selectedOptions: variants[0]!.optionValues } : {}) }));
    const list = JSON.parse((await ask(new Agent(), { port: place.apiPort, path: `/api/collections?page=1&limit=1&isActive=true&_store=${place.slug}`, read: true })).text) as { data: { collections: Array<{ slug: string }> } };
    const [home, all, some, product] = await Promise.all(["/", "/products", `/collections/${list.data.collections[0]!.slug}`, `/products/${pieces[0]!.slug}`].map((path) => readPage(place, path)));
    const shop = { place, home: home!, lists: [all!, some!], product: product!, pieces };

    for (const count of people) {
      const lag = monitorEventLoopDelay({ resolution: 20 });
      const [ordersBefore, leftBefore, workBefore, startedAt] = [await OrderModel.countDocuments(), await piecesLeft(), workNow(), Date.now()];
      lag.enable();
      const ownerWaits: Answered[] = [];
      let isOpen = true;
      const looking = (async () => {
        const agent = new Agent({ keepAlive: true });
        for (; isOpen; await sleep(1000)) for (const path of ["/api/orders?page=1&limit=20", "/api/orders/summary", "/api/analytics/kpis?range=last_30_days"]) ownerWaits.push(await ask(agent, { port: place.apiPort, path, headers: asOwner }));
      })();
      const { times, faults, answers } = await crowd(shop, count, Number(seconds));
      isOpen = false;
      await looking;
      lag.disable();
      const took = (Date.now() - startedAt) / 1000;
      const workAfter = workNow();
      const [ordersAfter, leftAfter] = [await OrderModel.countDocuments(), await piecesLeft()];
      const orders = times.get("Order")!.length;
      const answered = [...times.values()].reduce((sum, list) => sum + list.length, 0);

      say(`\n### ${count} people in the shop at the same time\n`);
      say(`${Math.round(answered / took)} answers every second, ${times.get("Page")!.length} visits and ${orders} orders in ${Math.round(took)} seconds.\n`);
      say("| | How many | Half waited at most | 95 of 100 | 99 of 100 |\n| --- | --- | --- | --- | --- |");
      for (const [name, waits] of [...kinds.map((kind) => [kind, times.get(kind)!] as const), ["The owner's lists", ownerWaits.map(({ ms }) => ms)] as const]) {
        const { count: many, middle, most, nearlyAll } = waitsOf(waits);
        say(`| ${name} | ${many} | ${middle} ms | ${most} ms | ${nearlyAll} ms |`);
      }
      say(`\nThe slowest addresses, for 95 of 100: ${slowestOf(answers).map(({ name, most, calling, count: many }) => `\`${name}\` ${most} ms (${calling} ms until the line was open, ${many} times)`).join("; ")}.`);
      const work = (["store", "api", "database", "shoppers"] as const).map((who) => (workBefore[who] === null || workAfter[who] === null ? "" : `${who} ${Math.round(((workAfter[who] - workBefore[who]) / took) * 100)}%`)).filter(Boolean);
      say(`\nWork, where 100% is one processor: ${work.join(", ")}. The pretend shoppers themselves were held up by ${Math.round(lag.percentile(95) / 1e6)} ms.\n`);
      check(faults.size === 0 && ownerWaits.every(({ status }) => status === 200), `every one of the ${answered} answers was right${faults.size ? `, but: ${[...faults].map(([what, many]) => `${many} × ${what}`).join(", ")}` : ""}`);
      check(ordersAfter - ordersBefore === orders && leftBefore - leftAfter === orders, `${orders} orders were made, ${ordersAfter - ordersBefore} are in the list, and ${leftBefore - leftAfter} pieces left the shelves`);
      if (count <= judgedCrowd) {
        const slow = (["Page", "Next page", "Order"] as const).map((kind) => [kind, waitsOf(times.get(kind)!).most] as const).filter(([, most]) => most > mostMayWaitMs);
        check(slow.length === 0, `95 of 100 wait less than ${mostMayWaitMs} ms${slow.length ? `, but not for: ${slow.map(([kind, most]) => `${kind} ${most} ms`).join(", ")}` : ""}`);
      }
    }

    const [orders, notices] = await Promise.all([OrderModel.find({ createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) }, customerName: "Busy Shopper" }).select("_id").lean(), NotificationModel.countDocuments({ entityType: "order", title: /^New order/ })]);
    await sayWhatTookTime();
    say("\n### At the end of the day\n");
    check(new Set(orders.map(({ _id }) => String(_id).slice(-6))).size === orders.length, `all ${orders.length} orders have a number of their own`);
    check(notices === orders.length, `the owner got a notice for each of them (${notices})`);
  });
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    problems.push("it stopped");
  })
  .finally(async () => {
    Object.values(started).forEach((app) => app.kill());
    if (process.env.GITHUB_STEP_SUMMARY && lines.length) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
    await disconnectDatabase();
    process.exitCode = problems.length ? 1 : 0;
  });
