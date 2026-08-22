import type { RequestHandler } from "express";
import { recordAuditLog } from "../services/audit-log.service.js";
import { ApiError } from "../utils/api-error.js";
import { tierCan, type PermissionAction, type PermissionResource } from "../utils/permissions.js";

/**
 * Staff-tier permission check — sits *inside* the `authorizeRoles` boundary
 * (which still does the coarser platform/store/customer split), narrowing
 * further by what this specific staff member's tier is allowed to do. A
 * platform_admin passes `authorizeRoles` but has no staffTier of their own
 * (see the User model), so this middleware is only ever mounted on routes
 * `authorizeRoles("super_admin", "store_admin")` already guards — a
 * platform_admin reaches those by impersonating a real staff account, which
 * does carry a real tier.
 *
 * A denial is also a fire-and-forget audit log entry (RBAC Phase 4) — never
 * awaited, and its own failure is swallowed by recordAuditLog itself, so a
 * logging problem can never turn into a second, confusing error on top of
 * the 403 the caller already gets.
 */
export const requirePermission =
  (resource: PermissionResource, action: PermissionAction): RequestHandler =>
  (req, _res, next) => {
    if (!req.authUser) {
      next(new ApiError(401, "Authentication required"));
      return;
    }

    if (!tierCan(req.authUser.staffTier, resource, action)) {
      void recordAuditLog({
        action: "permission.denied",
        actorId: req.authUser.userId,
        actorEmail: req.authUser.email,
        storeId: req.authUser.storeId,
        metadata: { resource, action, staffTier: req.authUser.staffTier, method: req.method, path: req.originalUrl }
      });
      next(new ApiError(403, "Your staff role doesn't have permission to do this"));
      return;
    }

    next();
  };
