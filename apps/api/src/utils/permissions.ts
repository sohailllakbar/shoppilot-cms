import { staffTiers, type StaffTier } from "../models/user.model.js";

/**
 * The permission matrix from the "Staff Permission Tiers" spec, as code.
 * `view` is read access; `manage` is create/update/delete. A tier not
 * listed for an action cannot perform it at all — there's no implicit
 * fallback.
 *
 * `orderStatus` and `customerContact` are deliberately split out from
 * `orders`/`customers`: Staff gets a narrower slice of each (update an
 * order's status, respond to a customer) without the fuller `manage`
 * grant (refunds, editing customer records) those resources otherwise
 * require Manager for.
 */
export const permissionMatrix = {
  orders: { view: ["owner", "manager", "staff", "viewer"], manage: ["owner", "manager"] },
  orderStatus: { view: [], manage: ["owner", "manager", "staff"] },
  products: { view: ["owner", "manager", "viewer"], manage: ["owner", "manager"] },
  customers: { view: ["owner", "manager", "viewer"], manage: ["owner", "manager"] },
  customerContact: { view: ["owner", "manager", "staff", "viewer"], manage: ["owner", "manager", "staff"] },
  marketing: { view: ["owner", "manager", "viewer"], manage: ["owner", "manager"] },
  analytics: { view: ["owner", "manager", "viewer"], manage: [] },
  websiteBuilder: { view: ["owner", "manager", "viewer"], manage: ["owner", "manager"] },
  settings: { view: ["owner", "manager"], manage: ["owner", "manager"] },
  staff: { view: ["owner"], manage: ["owner"] },
  billing: { view: ["owner"], manage: ["owner"] }
} as const satisfies Record<string, { view: readonly StaffTier[]; manage: readonly StaffTier[] }>;

export type PermissionResource = keyof typeof permissionMatrix;
export type PermissionAction = "view" | "manage";

/**
 * True if `tier` is allowed `action` on `resource`. `tier: null` (a
 * platform_admin, or a legacy account the backfill hasn't reached yet)
 * never passes — this is a fail-closed check by design, matching every
 * other tenant-boundary check in this codebase; a platform_admin's access
 * comes from impersonating a real staff account (which does carry a real
 * tier), not from bypassing the tier check itself.
 */
export const tierCan = (tier: StaffTier | null, resource: PermissionResource, action: PermissionAction): boolean => {
  if (!tier) return false;
  const allowed: readonly StaffTier[] = permissionMatrix[resource][action];
  return (allowed as readonly string[]).includes(tier);
};

export const isValidStaffTier = (value: unknown): value is StaffTier =>
  typeof value === "string" && (staffTiers as readonly string[]).includes(value);
