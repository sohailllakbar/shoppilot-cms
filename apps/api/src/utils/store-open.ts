type OpenSettings = { isStoreActive?: boolean | null; maintenanceMode?: boolean | null; maintenanceMessage?: string | null } | null;

/** Why the store takes no orders right now, in words for customers. Null while it is open. */
export const orderingClosedReason = (settings: OpenSettings) => {
  // A store without saved settings runs on the defaults, which are open.
  if (!settings || (settings.isStoreActive !== false && settings.maintenanceMode !== true)) return null;
  return settings.maintenanceMessage?.trim() || "We are not taking orders right now. Please check back soon.";
};
