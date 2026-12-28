/**
 * Checks the stock list: every product and size is in it without a record made by hand, a new number
 * reaches the shop, an order that comes in at the same moment is not lost, and the list says who
 * changed what.
 *
 *   pnpm --filter @shoppilot/api run verify stock-shelf
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { InventoryModel } from "../models/inventory.model.js";
import { ProductModel } from "../models/product.model.js";
import { StockRequestModel } from "../models/stockRequest.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { listStockChanges, listStockShelf, setStock } from "../services/stockShelf.service.js";
import { listStockShelfSchema } from "../validations/inventory.validation.js";
import { removeTestStore } from "./removeTestStore.js";

const check = (isRight: boolean, message: string) => {
  if (!isRight) throw new Error(`FAILED: ${message}`);
  console.log(`PASSED: ${message}`);
};
const shelf = (query: Record<string, string> = {}) => listStockShelf(listStockShelfSchema.parse({ query }).query);

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Shelf", slug: `verify-stock-shelf-${stamp}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      check((await shelf()).products.length === 0 && (await shelf()).counts.all === 0, "an empty shop has an empty list, and no error");

      const user = await UserModel.create({ name: "Sana", email: `verify-shelf-${stamp}@example.invalid`, password: `Verify-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const by = { createdBy: user._id, updatedBy: user._id };
      const category = await CategoryModel.create({ name: "Verify", slug: "verify", ...by });
      const product = (name: string, stock: number, more: object = {}) => ProductModel.create({ name, slug: name.toLowerCase().replaceAll(" ", "-"), category: category._id, price: 100, stock, sku: `S-${name}-${stamp}`, ...by, ...more });
      const size = (id: string, stock: number, enabled = true) => ({ id, title: id.toUpperCase(), optionSignature: `size:${id}`, stock, enabled, optionValues: [{ optionId: "size", optionLabel: "Size", valueId: id, valueLabel: id.toUpperCase() }] });
      const dress = await product("Dress", 13, { variants: [size("s", 0), size("m", 3), size("l", 10), size("xl", 50, false)] });
      const lamp = await product("lamp", 0);
      await product("Vase", 40);
      await product("Hidden box", 0, { isActive: false });

      const all = await shelf();
      check(all.products.map(({ name }) => name).join() === "Dress,Hidden box,lamp,Vase", "every product is there by itself, in the order of the alphabet");
      check(all.products[0]!.lines.map(({ label, stock }) => `${label}${stock}`).join() === "S0,M3,L10", "every size for sale is a line, and one that is switched off is not");
      check(all.counts.all === 4 && all.counts.low === 1 && all.counts.out === 2, "it counts what is running low and sold out, without hidden products");
      check((await shelf({ show: "out" })).products.map(({ name }) => name).join() === "lamp,Dress", "what is fully sold out comes before a missing size");
      check((await shelf({ show: "low" })).products.map(({ name }) => name).join() === "Dress", "running low shows only what runs low");
      check((await shelf({ search: "LAMP" })).products.length === 1 && (await shelf({ search: "(" })).products.length === 0, "it finds a product by its name, and a strange sign breaks nothing");
      const second = await shelf({ limit: "3", page: "2" });
      check(second.products.length === 1 && second.pagination.totalPages === 2, "a long list has pages");

      const saved = await setStock({ product: dress.id, variantId: "s", from: 0, to: 8 }, user.id);
      const after = await ProductModel.findById(dress._id);
      check(saved.stock === 8 && after!.variants.find(({ id }) => id === "s")!.stock === 8 && after!.stock === 21, "a new number reaches the shop, and the total of the product with it");

      // Somebody buys two while the owner still sees 10.
      await ProductModel.updateOne({ _id: dress._id, "variants.id": "l" }, { $inc: { "variants.$.stock": -2, stock: -2 } });
      check((await setStock({ product: dress.id, variantId: "l", from: 10, to: 15 }, user.id)).stock === 13, "an order that came in between is not lost");
      const tooMuch = await setStock({ product: dress.id, variantId: "m", from: 30, to: 0 }, user.id).then(() => "", (error: Error) => error.message);
      check(Boolean(tooMuch) && (await ProductModel.findById(dress._id))!.variants.find(({ id }) => id === "m")!.stock === 3, "more than there is cannot be taken away");

      await StockRequestModel.create({ product: lamp._id, variantId: "", choice: "", productName: "lamp", name: "Ali", phone: "0300 0000000", phoneKey: "3000000000" });
      check((await setStock({ product: lamp.id, variantId: "", from: 0, to: 4 }, user.id)).waiting === 1, "it says that a customer waits for this");

      await Promise.all([setStock({ product: lamp.id, variantId: "", from: 4, to: 5 }, user.id), setStock({ product: lamp.id, variantId: "", from: 4, to: 6 }, user.id)]);
      check((await ProductModel.findById(lamp._id))!.stock === 7 && (await InventoryModel.countDocuments({ product: lamp._id })) === 1, "two people at the same moment do not undo each other");

      const { changes } = await listStockChanges(dress.id);
      check(changes.length === 2 && changes.every(({ who }) => who === "Sana") && changes.map(({ label }) => label).join() === "L,S", "the list says who changed which size");
      const wrong = await Promise.all([setStock({ product: dress.id, variantId: "", from: 0, to: 5 }, user.id), setStock({ product: dress.id, variantId: "nope", from: 0, to: 5 }, user.id)].map((task) => task.then(() => false, () => true)));
      check(wrong.every(Boolean), "a product with sizes has no number of its own, and an unknown size is refused");
    });
  } finally {
    await removeTestStore(store);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
