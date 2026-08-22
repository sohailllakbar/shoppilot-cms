/**
 * Confirms low-stock/out-of-stock analytics sum *enabled variant* stock for
 * a variant-based product instead of trusting its stale top-level `stock`
 * field (F08) — creates one variant product whose top-level stock says
 * "healthy" but whose real sellable stock (summed enabled variants) is low,
 * and confirms analytics catches that; a disabled variant's stock must not
 * count. Cleans up regardless of outcome.
 *
 *   pnpm --filter @shoppilot/api exec tsx src/scripts/verify-variant-aware-stock.ts
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { ProductModel } from "../models/product.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { getProductAnalytics } from "../services/analytics.service.js";
import { logger } from "../utils/logger.js";

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  logger.info(`PASSED: ${message}`);
};

const run = async () => {
  await connectDatabase();

  const store = await StoreModel.create({ name: "Verify Variant Stock", slug: `verify-variant-stock-${Date.now()}`, status: "active" });

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const user = await UserModel.create({ name: "Verify Admin", email: `verify-variant-${Date.now()}@example.invalid`, password: "VerifyPass123!", role: "store_admin", storeId: store._id });
      const category = await CategoryModel.create({ name: "Verify Category", slug: "verify-category", createdBy: user._id, updatedBy: user._id });

      // Top-level stock says 999 (looks perfectly healthy) but real
      // sellable inventory — summed across enabled variants only — is 2.
      // The disabled variant's 500 units must NOT count.
      const product = await ProductModel.create({
        name: "Verify Variant Product",
        slug: "verify-variant-product",
        category: category._id,
        price: 1000,
        stock: 999,
        sku: `VERIFY-VAR-${Date.now()}`,
        createdBy: user._id,
        updatedBy: user._id,
        options: [{ id: "size", name: "Size", key: "size", choices: [{ id: "s", label: "S", value: "s" }, { id: "m", label: "M", value: "m" }] }],
        variants: [
          { id: "v1", title: "S", optionSignature: "size:s", stock: 1, enabled: true, optionValues: [{ optionId: "size", optionLabel: "Size", valueId: "s", valueLabel: "S" }] },
          { id: "v2", title: "M", optionSignature: "size:m", stock: 1, enabled: true, optionValues: [{ optionId: "size", optionLabel: "Size", valueId: "m", valueLabel: "M" }] },
          { id: "v3", title: "L (disabled)", optionSignature: "size:l", stock: 500, enabled: false, optionValues: [{ optionId: "size", optionLabel: "Size", valueId: "l", valueLabel: "L" }] }
        ]
      });

      const analytics = await getProductAnalytics({ lowStockThreshold: 5 });
      const listed = analytics.lowStockList.find((item) => String(item._id) === String(product._id));

      assert(Boolean(listed), "the variant product appears in lowStockList despite its top-level stock (999) being far above the threshold");
      assert(listed?.stock === 2, `effective stock is the sum of enabled variants (1+1=2), got ${listed?.stock}`);
    });
  } finally {
    await ProductModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await CategoryModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await UserModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
    await StoreModel.deleteOne({ _id: store._id });
  }
};

run()
  .catch((error) => {
    logger.error("verify-variant-aware-stock failed", { error: error instanceof Error ? error.message : String(error) });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
