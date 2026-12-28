/**
 * A shop that comes from another platform, over real HTTP: a product as the admin's "Move in" page sends it,
 * its sizes, and links in the form of the old platform, which must lead to the same product here.
 * Works in its own temporary stores and removes them afterwards. It copies no photo.
 *
 *   pnpm --filter @shoppilot/api run verify move-in
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { signAuthToken } from "../utils/jwt.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

const sizes = ["S", "M"];
const sizeOf = (label: string) => ({ optionId: "size", optionLabel: "Size", valueId: label.toLowerCase(), valueLabel: label });
/** What the "Move in" page makes of a product in the file. */
const movedProduct = (category: string, code: string) => ({
  name: "Lawn Kurta", slug: "lawn-kurta", sku: code, category, price: 4000, discountPrice: 3200, stock: 4, description: "Soft & light.\n\n• Two pockets", images: ["https://photos.example.com/front.jpg"], sizes, tags: ["summer"],
  options: [{ id: "size", name: "Size", key: "size", type: "button", choices: sizes.map((label, order) => ({ id: label.toLowerCase(), label, value: label.toLowerCase(), order })), source: "custom" }],
  variants: sizes.map((label, index) => ({ id: `variant-${label.toLowerCase()}`, title: label, optionSignature: `size:${label.toLowerCase()}`, optionValues: [sizeOf(label)], sku: `${code}-${label}`, price: null, discountPrice: null, stock: index ? 0 : 4, enabled: !index })),
  attributes: [{ id: "fabric", key: "fabric", label: "Fabric", type: "text", value: "Cotton", order: 0, source: "custom" }], metaTitle: "Lawn kurta for summer"
});

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const open = async (name: string) => {
    const store = await StoreModel.create({ name, slug: `${name.toLowerCase().replace(/ /g, "-")}-${stamp}`, status: "active" });
    const owner = await UserModel.create({ name: "Owner", email: `${store.slug}@example.invalid`, password: `Move-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
    const token = signAuthToken({ userId: owner.id, role: "store_admin", storeId: store.id });
    const send = async <T>(method: string, path: string, body?: unknown, isOwner = true) => {
      const response = await fetch(`${API_BASE_URL}${path}`, { method, headers: { "Content-Type": "application/json", "x-store-slug": store.slug, ...(isOwner ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
      const answer = (await response.json()) as { message?: string; data?: T };
      return { status: response.status, data: answer.data as T, text: JSON.stringify(answer) };
    };
    const leadsTo = async (path: string) => {
      const { page } = (await send<{ page: { found: boolean; movedTo: string; movedForGood: boolean } }>("GET", `/api/seo/page?path=${encodeURIComponent(path)}`, undefined, false)).data;
      return page.found ? `${page.movedTo}${page.movedForGood ? " for good" : ""}` : "nothing";
    };
    return { store, send, leadsTo };
  };

  const shops: Array<Awaited<ReturnType<typeof open>>> = [];
  try {
    const noor = await open("Verify Move In");
    shops.push(noor);
    const other = await open("Verify Move Beside");
    shops.push(other);

    const { data: made } = await noor.send<{ category: { _id: string } }>("POST", "/api/categories", { name: "Kurtas", slug: "kurtas" });
    const body = movedProduct(made.category._id, `MOVE-${stamp}`);
    const first = await noor.send<{ product: { _id: string } }>("POST", "/api/products", body);
    same(first.status, 201, "a product comes in as the page sends it");
    same((await noor.send("POST", "/api/products", body)).status, 409, "the same product cannot come twice");

    type Shown = { product: { sizes: string[]; metaTitle: string; variants: Array<{ title: string; sku: string; stock: number; enabled: boolean }>; attributes: Array<{ label: string; value: string }> } };
    const { product } = (await noor.send<Shown>("GET", "/api/products/slug/lawn-kurta", undefined, false)).data;
    same([product.variants.map(({ title, sku, stock, enabled }) => [title, sku, stock, enabled]), product.attributes.map(({ label, value }) => [label, value]), product.metaTitle], [[["S", `MOVE-${stamp}-S`, 4, true], ["M", `MOVE-${stamp}-M`, 0, false]], [["Fabric", "Cotton"]], "Lawn kurta for summer"], "shoppers find its sizes, codes, pieces and details");

    same([await noor.leadsTo("/product/lawn-kurta/"), await noor.leadsTo("/collections/summer/products/lawn-kurta")], ["/products/lawn-kurta for good", "/products/lawn-kurta for good"], "old links to the product lead to it for good");
    same([await noor.leadsTo("/product-category/clothing/kurtas/"), await noor.leadsTo("/collections/kurtas")], ["/categories/kurtas for good", "/categories/kurtas"], "old links to the category lead to it");
    same([await noor.leadsTo("/shop"), await noor.leadsTo("/my-account/orders")], ["/products", "/account"], "old links to the lists and the account lead to ours");
    same([await noor.leadsTo("/product/never-was"), await noor.leadsTo("/collections/never-was"), await other.leadsTo("/product/lawn-kurta")], ["nothing", "nothing", "nothing"], "what is not in this shop stays a missing page");

    await noor.send("POST", "/api/collections", { name: "Kurtas", slug: "kurtas" });
    same([await noor.leadsTo("/collections/kurtas"), await noor.leadsTo("/product-category/kurtas")], ["", "/categories/kurtas for good"], "a real collection of that name comes first");
    await noor.send("PATCH", `/api/products/${first.data.product._id}`, { isActive: false });
    same(await noor.leadsTo("/product/lawn-kurta"), "nothing", "a hidden product is not given away by its old link");

    const copy = (url: string, isOwner = true) => noor.send("POST", "/api/uploads/copy", { url }, isOwner).then(({ status }) => status);
    same([await copy("/etc/passwd"), await copy("http://127.0.0.1/a.jpg"), await copy("s3://photos/a.jpg"), await copy("https://photos.example.com/a.jpg", false)], [400, 400, 400, 401], "only photos on the internet can be copied, and only by the team");
  } finally {
    for (const { store } of shops) await removeTestStore(store);
  }
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
