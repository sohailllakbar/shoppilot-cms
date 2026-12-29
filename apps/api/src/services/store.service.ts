import { randomBytes } from "node:crypto";
import mongoose, { type QueryFilter } from "mongoose";
import { tenantContextStorage } from "../context/tenant-context.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel, type Store } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { escapeRegex } from "../utils/search.js";
import { passwordResetEmail, storeAdminWelcomeEmail } from "../utils/email-templates.js";
import { signAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";
import { sendEmail } from "../utils/mailer.js";
import { endSessions } from "./adminSession.service.js";
import { recordAuditLog } from "./audit-log.service.js";
import { getOrderSummary } from "./order.service.js";
import { assertStaffLimitNotReached, getPlanUsage } from "./plan-limit.service.js";
import { clearSecondStepOf } from "./secondStep.service.js";
import { getStoreSettings } from "./settings.service.js";
import { tenantScopedModels } from "./tenant-data.registry.js";
import type {
  CreateStoreAdminInput,
  CreateStoreInput,
  DeleteStoreInput,
  ListStoresQuery,
  UpdateStoreInput
} from "../validators/store.validation.js";

/** Who does it, for the activity log: the platform admin, or the owner of the store. */
export type Actor = {
  userId: string;
  /** The platform admin who looks at the store as this person. */
  impersonatedBy?: { userId: string; email: string } | null;
};

export const viaPlatform = (actor: Actor) => (actor.impersonatedBy ? { impersonatedBy: actor.impersonatedBy.email } : {});

export const generateTemporaryPassword = () => randomBytes(9).toString("base64url");

const runAsStore = <TResult>(storeId: string, task: () => Promise<TResult>) =>
  tenantContextStorage.run(
    { storeId, role: null, userId: null, isPlatformAdmin: false },
    task
  );

// Every audit entry snapshots the actor's email (see auditLog.model.ts), so
// every logging call site needs it — resolved once here rather than trusting
// a value passed in from the token (which only carries userId/role/storeId).
export const resolveActorEmail = async (actor: Actor) => {
  const user = await UserModel.findById(actor.userId).select("email").setOptions({ skipTenantScope: true });
  return user?.email ?? "unknown";
};

export const createStore = async (input: CreateStoreInput, actor: Actor) => {
  const existingStore = await StoreModel.exists({ slug: input.slug });

  if (existingStore) {
    const message = `The address "${input.slug}" is taken. Please choose another one.`;
    throw new ApiError(409, message, [{ field: "body.slug", message }]);
  }

  const store = await StoreModel.create({
    name: input.name,
    slug: input.slug,
    plan: input.plan,
    status: input.activateImmediately ? "active" : "pending"
  });

  const actorEmail = await resolveActorEmail(actor);
  await recordAuditLog({
    action: "store.created",
    actorId: actor.userId,
    actorEmail,
    storeId: store.id,
    storeSlug: store.slug,
    metadata: { plan: store.plan, status: store.status }
  });

  // So that the shop has its own name from the first visitor on. Without this it is made on the first visit.
  await tenantContextStorage
    .run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, getStoreSettings)
    .catch((error: unknown) => logger.warn("Could not prepare the settings of a new store", { storeId: store.id, error: error instanceof Error ? error.message : String(error) }));

  return store;
};

const buildStoreFilter = (query: ListStoresQuery): QueryFilter<Store> => {
  const filter: QueryFilter<Store> = {};

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");

    filter.$or = [{ name: searchPattern }, { slug: searchPattern }];
  }

  if (query.status) {
    filter.status = query.status;
  }

  return filter;
};

export const listStores = async (query: ListStoresQuery) => {
  const filter = buildStoreFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    StoreModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    StoreModel.countDocuments(filter)
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const getStoreBySlug = async (slug: string) => {
  const store = await StoreModel.findOne({ slug });

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  return store;
};

export const createStoreAdmin = async (storeId: string, input: CreateStoreAdminInput, actor: Actor) => {
  const store = await StoreModel.findById(storeId);

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  await assertStaffLimitNotReached(storeId);

  // Staff email is globally unique (see the partial unique index on User), so
  // this check intentionally runs outside any store's tenant scope.
  // A shopper with the same email is no problem: customers have accounts of their own.
  const existingUser = await UserModel.exists({ email: input.email, role: { $ne: "customer" } }).setOptions({ skipTenantScope: true });

  if (existingUser) {
    throw new ApiError(409, "Somebody already signs in to an admin with this email. Please use another email.");
  }

  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    password: input.password,
    role: "store_admin",
    staffTier: input.staffTier,
    storeId: store._id
  });

  // Skip the welcome email for a pending store — its login is blocked until
  // a platform admin activates it, so "here's your login" would be
  // misleading to send right now. (There's no automatic "you're live now"
  // email triggered by activation yet; the credentials still show on-screen
  // either way.)
  const emailed =
    store.status === "active"
      ? await sendEmail({
          to: input.email,
          ...storeAdminWelcomeEmail({ storeName: store.name, email: input.email, password: input.password })
        })
      : false;

  const actorEmail = await resolveActorEmail(actor);
  await recordAuditLog({
    action: "store.admin_created",
    actorId: actor.userId,
    actorEmail,
    storeId: store.id,
    storeSlug: store.slug,
    metadata: { newAdminEmail: user.email, staffTier: user.staffTier, emailed, ...viaPlatform(actor) }
  });

  return { admin: user.toSafeUser(), emailed };
};

const auditActionForStatusChange = (previousStatus: Store["status"], nextStatus: Store["status"]) => {
  if (previousStatus === nextStatus) return "store.updated" as const;
  if (nextStatus === "suspended") return "store.suspended" as const;
  if (nextStatus === "active" && previousStatus === "pending") return "store.activated" as const;
  if (nextStatus === "active") return "store.reactivated" as const;
  return "store.updated" as const;
};

export const updateStore = async (id: string, input: UpdateStoreInput, actor: Actor) => {
  const previous = await StoreModel.findById(id).select("status");

  if (!previous) {
    throw new ApiError(404, "Store not found");
  }

  // slug is intentionally not editable here — changing it would break the
  // client's existing subdomain and any links already handed out for it.
  const store = await StoreModel.findByIdAndUpdate(
    id,
    { $set: input },
    { returnDocument: "after", runValidators: true }
  );

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  const actorEmail = await resolveActorEmail(actor);
  await recordAuditLog({
    action: input.status ? auditActionForStatusChange(previous.status, store.status) : "store.updated",
    actorId: actor.userId,
    actorEmail,
    storeId: store.id,
    storeSlug: store.slug,
    metadata: { changes: input }
  });

  return store;
};

export const deleteStore = async (id: string, input: DeleteStoreInput, actor: Actor) => {
  const store = await StoreModel.findById(id);

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  if (input.confirmSlug !== store.slug) {
    throw new ApiError(400, "Confirmation slug does not match this store");
  }

  await eraseStore(store, actor);
};

/** A store with everything in it. */
export const eraseStore = async (store: { id: string; _id: mongoose.Types.ObjectId; name: string; slug: string }, actor: Actor, reason?: string) => {
  // Cascade-deletes every tenant-scoped collection for this store (catalog,
  // orders, customers, the store's own admin/staff logins, everything listed
  // in tenant-data.registry.ts) and the Store record itself inside one
  // transaction, so deleting a store from the platform console actually
  // offboards the client instead of leaving their data orphaned in Mongo.
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      // One at a time: a transaction cannot run several operations at once, and
      // doing so makes the delete fail at random.
      for (const model of tenantScopedModels) {
        await model.deleteMany({ storeId: store._id }).session(session).setOptions({ skipTenantScope: true });
      }

      await StoreModel.deleteOne({ _id: store._id }).session(session);
    });
  } finally {
    await session.endSession();
  }

  // Only reached if the transaction committed successfully — a store that
  // failed to delete shouldn't get a "deleted" entry in its own audit trail.
  const actorEmail = await resolveActorEmail(actor);
  await recordAuditLog({
    action: "store.deleted",
    actorId: actor.userId,
    actorEmail,
    storeId: store.id,
    storeSlug: store.slug,
    metadata: { storeName: store.name, ...(reason ? { reason } : {}) }
  });
};

export const getStoreOverview = async (id: string) => {
  const store = await StoreModel.findById(id);

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  const [orderSummary, productCount, customerCount, admins, planUsage, settings] = await runAsStore(id, () =>
    Promise.all([
      getOrderSummary(),
      ProductModel.countDocuments(),
      UserModel.countDocuments({ role: "customer" }),
      UserModel.find({ role: { $in: ["super_admin", "store_admin"] } })
        .select("name email staffTier isActive lastLoginAt createdAt secondStepSince")
        .sort({ createdAt: 1 }),
      getPlanUsage(id),
      SettingsModel.findOne().select("currencySymbol").lean()
    ])
  );

  return {
    store,
    overview: { orderSummary, productCount, customerCount, currencySymbol: settings?.currencySymbol || "Rs" },
    admins,
    planUsage
  };
};

export const resetStoreAdminPassword = async (storeId: string, adminUserId: string, actor: Actor) => {
  const newPassword = generateTemporaryPassword();

  const [store, admin] = await Promise.all([
    StoreModel.findById(storeId),
    runAsStore(storeId, async () => {
      const found = await UserModel.findOne({ _id: adminUserId, role: { $in: ["super_admin", "store_admin"] } });

      if (!found) {
        return null;
      }

      found.password = newPassword;
      // Whoever was signed in with the old password has to sign in again.
      found.passwordChangedAt = new Date();
      await found.save();
      return found;
    })
  ]);

  if (!store || !admin) {
    throw new ApiError(404, "Store admin not found");
  }
  await endSessions(admin.id);

  const emailed = await sendEmail({
    to: admin.email,
    ...passwordResetEmail({ storeName: store.name, email: admin.email, password: newPassword })
  });

  const actorEmail = await resolveActorEmail(actor);
  await recordAuditLog({
    action: "store.admin_password_reset",
    actorId: actor.userId,
    actorEmail,
    storeId: store.id,
    storeSlug: store.slug,
    metadata: { targetAdminEmail: admin.email, emailed, ...viaPlatform(actor) }
  });

  return { admin: admin.toSafeUser(), newPassword, emailed };
};

/** Somebody has lost their phone and their spare codes. The password stays as it is. */
export const removeSecondStep = async (storeId: string, adminUserId: string, actor: Actor) => {
  const [store, admin] = await Promise.all([
    StoreModel.findById(storeId).select("slug"),
    runAsStore(storeId, async () => await UserModel.findOne({ _id: adminUserId, role: { $in: ["super_admin", "store_admin"] } }))
  ]);
  if (!store || !admin) throw new ApiError(404, "Store admin not found");
  if (!admin.secondStepSince) throw new ApiError(409, "The second step is off already");

  await clearSecondStepOf(admin);
  await recordAuditLog({
    action: "store.admin_second_step_removed",
    actorId: actor.userId,
    actorEmail: await resolveActorEmail(actor),
    storeId: store.id,
    storeSlug: store.slug,
    metadata: { targetAdminEmail: admin.email, ...viaPlatform(actor) }
  });
  return { ...admin.toSafeUser(), hasSecondStep: false };
};

export const impersonateStore = async (storeId: string, adminId: string | undefined, actor: Actor) => {
  const store = await StoreModel.findById(storeId);

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  if (store.status !== "active") {
    throw new ApiError(400, "Only an active store can be impersonated");
  }

  // The query must be awaited *inside* this callback (not just returned) —
  // AsyncLocalStorage only tracks continuations rooted synchronously inside
  // run()'s callback; returning an un-awaited Mongoose query defers its
  // actual .exec() until after run() has already returned, by which point
  // the tenant-scope plugin's pre-hook sees no context at all. See the same
  // fix/comment in platform.service.ts's getPlatformOverview.
  const targetAdmin = await runAsStore(storeId, async () => {
    if (adminId) {
      return await UserModel.findOne({ _id: adminId, role: { $in: ["super_admin", "store_admin"] }, isActive: true });
    }
    return await UserModel.findOne({ role: { $in: ["super_admin", "store_admin"] }, isActive: true }).sort({ createdAt: 1 });
  });

  if (!targetAdmin) {
    throw new ApiError(404, "No active admin found to impersonate for this store");
  }

  const actorEmail = await resolveActorEmail(actor);

  // Short, fixed expiry regardless of the normal 7-day session length — this
  // token grants access to someone else's account, so the risk window stays
  // bounded even if it's never explicitly "exited" client-side.
  const token = signAuthToken(
    {
      userId: targetAdmin.id,
      role: targetAdmin.role,
      storeId,
      impersonatedBy: { userId: actor.userId, email: actorEmail }
    },
    { expiresIn: "30m" }
  );

  await recordAuditLog({
    action: "store.impersonation_started",
    actorId: actor.userId,
    actorEmail,
    storeId: store.id,
    storeSlug: store.slug,
    metadata: { impersonatedAdminId: targetAdmin.id, impersonatedAdminEmail: targetAdmin.email }
  });

  return {
    token,
    expiresInMinutes: 30,
    admin: targetAdmin.toSafeUser(),
    store: { id: store.id, name: store.name, slug: store.slug }
  };
};
