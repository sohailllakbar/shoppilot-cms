import bcrypt from "bcryptjs";
import { Schema, model, type HydratedDocument, type Model, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const userRoles = ["platform_admin", "super_admin", "store_admin", "customer"] as const;

export type UserRole = (typeof userRoles)[number];

const staffRoles: UserRole[] = ["platform_admin", "super_admin", "store_admin"];

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  storeId: string | null;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type User = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  storeId: Types.ObjectId | null;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type UserMethods = {
  comparePassword(candidatePassword: string): Promise<boolean>;
  toSafeUser(): SafeUser;
};

type UserModel = Model<User, object, UserMethods>;

export type UserDocument = HydratedDocument<User, UserMethods>;

const userSchema = new Schema<User, UserModel, UserMethods>(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },
    role: {
      type: String,
      enum: userRoles,
      default: "customer",
      required: true
    },
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      default: null,
      index: true,
      required: function requiredUnlessPlatformAdmin(this: { role: UserRole }) {
        return this.role !== "platform_admin";
      }
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true
    },
    lastLoginAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Staff (platform_admin/super_admin/store_admin) keep globally-unique email.
// Customers get per-store uniqueness so the same shopper can hold independent
// accounts at different client stores.
userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { role: { $in: staffRoles } } }
);
userSchema.index(
  { storeId: 1, email: 1 },
  { unique: true, partialFilterExpression: { role: "customer" } }
);

// authenticate() looks up the current user before that request's own tenant
// context is known, so its lookup passes `{ skipTenantScope: true }` to opt out
// of this plugin's automatic query scoping for that one call.
userSchema.plugin(tenantScopePlugin);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) {
    next();
    return;
  }

  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword: string) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeUser = function toSafeUser() {
  return {
    id: this.id,
    name: this.name,
    email: this.email,
    role: this.role,
    storeId: this.storeId ? String(this.storeId) : null,
    isActive: this.isActive,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

export const UserModel = model<User, UserModel>("User", userSchema);
