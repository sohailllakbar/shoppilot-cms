import bcrypt from "bcryptjs";
import { Schema, model, type HydratedDocument, type Model, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const userRoles = ["platform_admin", "super_admin", "store_admin", "customer"] as const;

export type UserRole = (typeof userRoles)[number];

export const staffRoles: UserRole[] = ["platform_admin", "super_admin", "store_admin"];

/**
 * Per-store staff permission tier (see the "Staff Permission Tiers" spec).
 * Only meaningful for `super_admin`/`store_admin` — null for
 * `platform_admin` (a different, platform-level concern) and `customer`
 * (not staff at all). Owner is the pre-RBAC default: every account that
 * existed before this field was added is backfilled to `owner`, so nothing
 * loses access the day this ships (see scripts/migrate-staff-tiers.ts).
 */
export const staffTiers = ["owner", "manager", "staff", "viewer"] as const;

export type StaffTier = (typeof staffTiers)[number];

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  staffTier: StaffTier | null;
  storeId: string | null;
  isActive: boolean;
  hasSecondStep: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type SecondStep = {
  /** Locked with the secret of the server. */
  secret?: string;
  /** The half minute of the last code, so that nobody uses it twice. */
  lastStep?: number;
  /** Tries since the last right code. */
  wrong?: number;
  wrongAt?: Date;
  /** Only the hashes of the spare codes. */
  codes?: string[];
  /** A secret that waits for its first right code. */
  pending?: string;
  pendingAt?: Date;
};

/** One place where a shopper has things sent. The parts are those of utils/address.ts. */
export type SavedAddress = { _id: Types.ObjectId | string; name: string; phone: string; street: string; city: string; region: string; postcode: string; addressCode: string; country: string };

export type User = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  staffTier: StaffTier | null;
  storeId: Types.ObjectId | null;
  isActive: boolean;
  lastLoginAt: Date | null;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  /** Sessions issued before this are no longer accepted (see auth.middleware.ts). */
  passwordChangedAt: Date | null;
  /** "Sign out everywhere else": also ends sign-ins from before there was a list of devices. */
  sessionsEndedAt?: Date | null;
  /** Since when a code from the phone is asked for after the password. Nothing: it is off. */
  secondStepSince: Date | null;
  /** Never read by accident. See secondStep.service.ts. */
  secondStep?: SecondStep;
  /** Only of shoppers, the first one is the usual one. Never read by accident. See customerAddress.service.ts. */
  addresses?: SavedAddress[];
  createdAt: Date;
  updatedAt: Date;
};

type UserMethods = {
  comparePassword(candidatePassword: string): Promise<boolean>;
  toSafeUser(): SafeUser;
};

type UserModel = Model<User, object, UserMethods>;

export type UserDocument = HydratedDocument<User, UserMethods>;

const text = { type: String, default: "", trim: true };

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
    staffTier: {
      type: String,
      enum: staffTiers,
      default: null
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
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
      index: { sparse: true }
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false
    },
    passwordChangedAt: {
      type: Date,
      default: null
    },
    sessionsEndedAt: Date,
    secondStepSince: {
      type: Date,
      default: null
    },
    secondStep: {
      type: new Schema<SecondStep>({ secret: String, lastStep: Number, wrong: Number, wrongAt: Date, codes: { type: [String], default: undefined }, pending: String, pendingAt: Date }, { _id: false }),
      select: false
    },
    addresses: {
      type: [new Schema({ name: text, phone: text, street: text, city: text, region: text, postcode: text, addressCode: text, country: text })],
      default: undefined,
      select: false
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

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 12);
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
    staffTier: this.staffTier ?? null,
    storeId: this.storeId ? String(this.storeId) : null,
    isActive: this.isActive,
    hasSecondStep: Boolean(this.secondStepSince),
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

export const UserModel = model<User, UserModel>("User", userSchema);
