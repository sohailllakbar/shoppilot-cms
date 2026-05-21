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

  const user = await UserModel.create(input);
  const safeUser = user.toSafeUser();

  return {
    token: signAuthToken({
      userId: safeUser.id,
      role: safeUser.role
    }),
    user: safeUser
  };
};

export const loginUser = async (input: LoginInput): Promise<AuthResult> => {
  const user = await UserModel.findOne({ email: input.email }).select("+password");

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
      role: safeUser.role
    }),
    user: safeUser
  };
};
