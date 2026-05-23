import { z } from "zod";

const optionalNonEmptyString = (message: string) => z.string().trim().min(1, message).optional();

const optionalString = z.string().trim().optional();

const optionalUrlOrEmpty = (message: string) =>
  z.string().trim().url(message).or(z.literal("")).optional();

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, "Color must be a valid hex color")
  .optional();

const socialLinksSchema = z
  .object({
    facebook: optionalUrlOrEmpty("Facebook URL must be valid"),
    instagram: optionalUrlOrEmpty("Instagram URL must be valid"),
    twitter: optionalUrlOrEmpty("Twitter URL must be valid"),
    linkedin: optionalUrlOrEmpty("LinkedIn URL must be valid"),
    youtube: optionalUrlOrEmpty("YouTube URL must be valid"),
    tiktok: optionalUrlOrEmpty("TikTok URL must be valid"),
    whatsapp: optionalString
  })
  .partial();

export const updateSettingsSchema = z.object({
  body: z
    .object({
      storeName: optionalNonEmptyString("Store name cannot be empty"),
      storeTagline: optionalString,
      storeDescription: optionalString,
      storeEmail: z.string().trim().email("Store email must be a valid email address").optional(),
      storePhone: optionalString,
      storeAddress: optionalString,
      supportEmail: z.string().trim().email("Support email must be a valid email address").optional(),
      logo: optionalUrlOrEmpty("Logo URL must be valid"),
      logoPublicId: optionalString,
      favicon: optionalUrlOrEmpty("Favicon URL must be valid"),
      faviconPublicId: optionalString,
      primaryColor: hexColorSchema,
      secondaryColor: hexColorSchema,
      metaTitle: optionalString,
      metaDescription: optionalString,
      metaKeywords: z.array(z.string().trim().min(1, "Meta keyword cannot be empty")).optional(),
      ogImage: optionalUrlOrEmpty("Open Graph image URL must be valid"),
      ogImagePublicId: optionalString,
      socialLinks: socialLinksSchema.optional(),
      currency: z.string().trim().min(1, "Currency cannot be empty").transform((value) => value.toUpperCase()).optional(),
      currencySymbol: optionalNonEmptyString("Currency symbol cannot be empty"),
      country: optionalNonEmptyString("Country cannot be empty"),
      timezone: optionalNonEmptyString("Timezone cannot be empty"),
      language: optionalNonEmptyString("Language cannot be empty"),
      deliveryFee: z.number().min(0, "Delivery fee cannot be negative").optional(),
      freeDeliveryThreshold: z.number().min(0, "Free delivery threshold cannot be negative").optional(),
      taxRate: z.number().min(0, "Tax rate cannot be negative").max(100, "Tax rate cannot be greater than 100").optional(),
      cashOnDeliveryEnabled: z.boolean().optional(),
      onlinePaymentEnabled: z.boolean().optional(),
      bankTransferEnabled: z.boolean().optional(),
      maintenanceMode: z.boolean().optional(),
      maintenanceMessage: optionalString,
      isStoreActive: z.boolean().optional(),
      copyrightText: optionalString,
      privacyPolicyUrl: optionalUrlOrEmpty("Privacy policy URL must be valid"),
      termsAndConditionsUrl: optionalUrlOrEmpty("Terms and conditions URL must be valid"),
      returnPolicyUrl: optionalUrlOrEmpty("Return policy URL must be valid")
    })
    .refine((body) => Object.keys(body).length > 0, {
      message: "At least one settings field is required"
    })
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>["body"];
