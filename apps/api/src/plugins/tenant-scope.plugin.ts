import { Types, type Aggregate, type MongooseDefaultQueryMiddleware, type Query, type Schema } from "mongoose";
import { getTenantContext, isTenantScopeBypassed } from "../context/tenant-context.js";
import { ApiError } from "../utils/api-error.js";

const scopedQueryMethods: MongooseDefaultQueryMiddleware[] = [
  "find",
  "findOne",
  "findOneAndUpdate",
  "findOneAndDelete",
  "countDocuments",
  "updateMany",
  "updateOne",
  "deleteMany",
  "deleteOne",
  "distinct"
];

const storeContextRequiredError = () => new ApiError(400, "Store context required");

/**
 * Auto-scopes every query, aggregate, and document create/insert on a schema to the
 * current request's storeId (read from AsyncLocalStorage). Fails closed: with no
 * bypass and no storeId in context, the operation is rejected rather than silently
 * returning cross-tenant data. Each model must still declare its own `storeId`
 * field explicitly (this plugin only wires behavior).
 */
export const tenantScopePlugin = (schema: Schema): void => {
  schema.pre(scopedQueryMethods, function tenantScopeQuery(this: Query<unknown, unknown>, next) {
    if (isTenantScopeBypassed() || this.getOptions().skipTenantScope) {
      next();
      return;
    }

    const context = getTenantContext();

    if (!context?.storeId) {
      next(storeContextRequiredError());
      return;
    }

    this.where({ storeId: context.storeId });
    next();
  });

  schema.pre("aggregate", function tenantScopeAggregate(this: Aggregate<unknown[]>, next) {
    if (isTenantScopeBypassed()) {
      next();
      return;
    }

    const context = getTenantContext();

    if (!context?.storeId) {
      next(storeContextRequiredError());
      return;
    }

    this.pipeline().unshift({ $match: { storeId: new Types.ObjectId(context.storeId) } });
    next();
  });

  schema.pre("validate", function tenantScopeValidate(next) {
    const document = this as unknown as { isNew: boolean; storeId?: unknown };

    // Only auto-stamp when storeId was never set at all. A document that
    // explicitly sets storeId to null (e.g. a platform_admin User, which has
    // no store) must not be silently overwritten with the ambient context.
    if (document.isNew && document.storeId === undefined && !isTenantScopeBypassed()) {
      const context = getTenantContext();

      if (context?.storeId) {
        document.storeId = context.storeId;
      }
    }

    next();
  });

  schema.pre("insertMany", function tenantScopeInsertMany(next, docs: Array<{ storeId?: unknown }>) {
    if (isTenantScopeBypassed()) {
      next();
      return;
    }

    const context = getTenantContext();

    if (context?.storeId) {
      for (const doc of docs) {
        if (doc.storeId === undefined) {
          doc.storeId = context.storeId;
        }
      }
    }

    next();
  });
};
