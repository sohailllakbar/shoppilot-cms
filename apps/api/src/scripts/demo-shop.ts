/**
 * Makes a full demo shop to show to a new client: products, collections, a sale, a designed home page,
 * reviews, customers and two months of orders. Run it again for a fresh one.
 *
 *   pnpm --filter @shoppilot/api run demo-shop
 *   pnpm --filter @shoppilot/api run demo-shop --name "Sana's Boutique"
 *   pnpm --filter @shoppilot/api run demo-shop --type jewellery --slug demo-jewellery
 *   pnpm --filter @shoppilot/api run demo-shop:remove
 *
 * It only ever changes a shop that it made itself: those are marked (isDemo) in the database.
 */
import { parseArgs } from "node:util";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { env } from "../config/env.js";
import type { StoreTypeId } from "../models/settings.model.js";
import { shopKits } from "../shopKits/index.js";
import { makeDemoShop, removeDemoShop } from "./demoShop.js";

const run = async () => {
  const { values } = parseArgs({ args: process.argv.slice(2).filter((word) => word !== "--"), options: { remove: { type: "boolean", default: false }, name: { type: "string" }, type: { type: "string", default: "clothes" }, slug: { type: "string", default: "demo" } } });
  const { slug } = values;
  const type = values.type as StoreTypeId;
  const kit = shopKits[type];
  if (!kit) throw new Error(`There is no demo for "${type}". Choose one of: ${Object.keys(shopKits).join(", ")}`);
  const name = values.name?.trim() || kit.demo.name;
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) throw new Error("The address may only have small letters, numbers and -");

  await connectDatabase();
  const wasThere = await removeDemoShop(slug);
  if (values.remove) return console.log(wasThere ? `The demo shop "${slug}" is gone. No other shop was changed.` : `There is no demo shop "${slug}".`);

  try {
    const shop = await makeDemoShop(slug, name, type);
    const address = env.storefrontUrl.includes("{slug}") ? env.storefrontUrl.replace("{slug}", slug) : `http://${slug}.localhost:3000`;
    console.log(`\n${name} is ready: ${shop.products} products and ${shop.orders} orders.\n\n  Shop:     ${address}\n  Admin:    ${env.adminUrl}/login\n  Email:    ${shop.email}\n  Password: ${shop.password}\n\nYou see this password only now. Run the command again for a fresh shop and a new password.\nTake it away with: pnpm --filter @shoppilot/api run demo-shop:remove\n`);
  } catch (error) {
    // Half a shop helps nobody.
    await removeDemoShop(slug);
    throw error;
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
