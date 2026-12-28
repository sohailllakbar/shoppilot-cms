import type { StaffTier, UserRole } from "../models/user.model.js";

declare global {
  namespace Express {
    interface Request {
      authUser?: {
        userId: string;
        email: string;
        role: UserRole;
        staffTier: StaffTier | null;
        storeId: string | null;
        impersonatedBy?: { userId: string; email: string } | null;
        /** The device in the list of signed-in devices. Shoppers and "View as Admin" have none. */
        sessionId?: string | null;
      };
      /** Whose bag this is: a signed-in user or a guest. Set by shopper.middleware.ts. */
      shopper?: {
        id: string;
        isGuest: boolean;
        /** Only on the request that started a new guest bag. The browser must keep it. */
        newGuestToken?: string;
      };
    }
  }
}
