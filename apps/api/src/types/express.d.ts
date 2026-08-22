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
      };
    }
  }
}
