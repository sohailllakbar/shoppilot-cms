import type { Types } from "mongoose";
import { StoreModel } from "../models/store.model.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";

/**
 * Deletes a verify script's own temporary store and every record that belongs to it, including the
 * ones created on the side (notifications, default settings). Refuses anything that is not a
 * temporary store, so a wrong id can never reach a real one.
 */
export const removeTestStore = async (store: { _id: Types.ObjectId; slug: string }) => {
  if (!store.slug.startsWith("verify-")) throw new Error(`Refusing to delete "${store.slug}": it is not a temporary test store`);

  await Promise.all(tenantScopedModels.map((model) => model.collection.deleteMany({ storeId: store._id })));
  await StoreModel.deleteOne({ _id: store._id });
};
