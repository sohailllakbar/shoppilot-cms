import { getTenantContext } from "../context/tenant-context.js";
import { ApiError } from "../utils/api-error.js";
import { signAuthToken } from "../utils/jwt.js";
import { UserModel, type SafeUser } from "../models/user.model.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validation.js";

type AuthResult = {
  token: string;
  user: SafeUser;
};

export const registerUser = async (input: RegisterInput): Promise<AuthResult> => {
  const existingUser = await UserModel.exists({ email: input.email });

  if (existingUser) {
    throw new ApiError(409, "Email is already registered");
  }

  const storeId = input.role === "platform_admin" ? null : getTenantContext()?.storeId ?? null;
  const user = await UserModel.create({ ...input, storeId });
  const safeUser = user.toSafeUser();

  return {
    token: signAuthToken({
      userId: safeUser.id,
      role: safeUser.role,
      storeId: safeUser.storeId
    }),
    user: safeUser
  };
};

export const loginUser = async (input: LoginInput): Promise<AuthResult> => {
  // Login happens before any store is known for this request, so the lookup
  // bypasses tenant scoping outright: staff email is globally unique so this is
  // unambiguous; customer email is unique per store, so once storefront/admin
  // requests carry a resolved storeId ahead of login (subdomain routing, future
  // work), this should scope by that storeId instead of bypassing.
  const user = await UserModel.findOne({ email: input.email })
    .select("+password")
    .setOptions({ skipTenantScope: true });

  if (!user || !(await user.comparePassword(input.password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (!user.isActive) {
    throw new ApiError(403, "User account is inactive");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const safeUser = user.toSafeUser();

  return {
    token: signAuthToken({
      userId: safeUser.id,
      role: safeUser.role,
      storeId: safeUser.storeId
    }),
    user: safeUser
  };
};
