import type { UserRole } from "../models/user.model.js";

declare global {
  namespace Express {
    interface Request {
      authUser?: {
        userId: string;
        role: UserRole;
        storeId: string | null;
      };
    }
  }
}
