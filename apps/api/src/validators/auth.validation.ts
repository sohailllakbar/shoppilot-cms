import { z } from "zod";

/**
 * Public customer registration. Unknown keys are stripped. `role` was previously an arbitrary caller-supplied field accepting any
 * of userRoles, including platform_admin/super_admin/store_admin — a raw
 * API call, not just the storefront's own account form (which only ever
 * sent "customer"), could self-register as platform_admin. Staff accounts
 * already have a real, controlled creation path (store.service.ts's
 * createStoreAdmin, gated by authorizeRoles("platform_admin")) — this
 * endpoint has no legitimate reason to grant any role beyond customer, so
 * the field is removed rather than merely restricted.
 */
export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(8, "Please choose a password with at least 8 characters").max(128, "The password can have at most 128 characters")
  })
});

/** How a device calls itself, for the list of devices. */
const device = z.string().trim().max(60).optional();
const code = z.string({ required_error: "Please type the code" }).trim().min(6, "Please type the whole code").max(40);

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(1),
    device
  })
});

export const loginCodeSchema = z.object({ body: z.object({ ticket: z.string().min(20).max(1000), code, device }) });

/** For the page about one's own sign-in. */
const password = z.string({ required_error: "Please type your password" }).min(1, "Please type your password").max(128);
export const startSecondStepSchema = z.object({ body: z.object({ password }) });
export const confirmSecondStepSchema = z.object({ body: z.object({ code }) });
export const passwordAndCodeSchema = z.object({ body: z.object({ password, code }) });
export const sessionIdSchema = z.object({ params: z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, "This device is not in your list") }) });

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().trim().email().toLowerCase()
  })
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(20).max(200),
    password: z.string().min(8, "Please choose a password with at least 8 characters").max(128, "The password can have at most 128 characters")
  })
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string({ required_error: "Please type the password you have now" }).min(1, "Please type the password you have now").max(128),
    password: z.string({ required_error: "Please choose a new password" }).min(8, "The new password needs at least 8 characters").max(128, "The new password can have at most 128 characters"),
    device
  })
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>["body"];
export type LoginCodeInput = z.infer<typeof loginCodeSchema>["body"];
export type LoginInput = z.infer<typeof loginSchema>["body"];
export type RegisterInput = z.infer<typeof registerSchema>["body"];
