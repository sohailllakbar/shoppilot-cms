import { tenantContextStorage } from "../context/tenant-context.js";
import { SettingsModel, type StoreTypeId } from "../models/settings.model.js";
import { UserModel } from "../models/user.model.js";
import { shopKits } from "../shopKits/index.js";
import { kitIn } from "../shopKits/kitIn.js";
import { placeOf, places } from "../shopKits/places.js";
import { ApiError } from "../utils/api-error.js";
import { daysToSendBack, paysAtTheDoor } from "../utils/habits.js";
import { logger } from "../utils/logger.js";
import type { OpenShopInput } from "../validators/store.validation.js";
import { fillShop } from "./shopKit.service.js";
import { createStore, createStoreAdmin, eraseStore, generateTemporaryPassword, type Actor } from "./store.service.js";

/** What can be chosen for a new shop, with a few photos of each trade as it looks in this country. */
export const listShopKits = (country = "") => ({
  kits: Object.values(shopKits).map((kit) => kitIn(kit, placeOf(country))).map(({ type, look, colours, categories, products }) => ({
    type,
    look,
    primaryColor: colours.primary,
    secondaryColor: colours.secondary,
    photo: categories[0]!.image,
    // The newest stand at the end.
    products: products.slice(-4).reverse().map(({ name, images }) => ({ name, image: images[0]! })),
    productCount: products.length
  })),
  countries: places.map(({ country, currency }) => ({ country, currency }))
});

/**
 * A finished shop in one step: its look, pages and sample products, and the sign-in of its owner. If
 * anything goes wrong, nothing of it stays behind. It takes no orders until the samples are gone.
 */
export const openShop = async (input: OpenShopInput, actor: Actor) => {
  const isTaken = await UserModel.exists({ email: input.owner.email, role: { $ne: "customer" } }).setOptions({ skipTenantScope: true });
  if (isTaken) {
    const message = "Somebody already signs in to an admin with this email. Please use another email.";
    throw new ApiError(409, message, [{ field: "body.owner.email", message }]);
  }

  const { type, look, primaryColor: primary, secondaryColor: secondary, name, slug, plan, activateImmediately } = input;
  const place = placeOf(input.country);
  const kit = { ...kitIn(shopKits[type as StoreTypeId], place), look, colours: { primary, secondary } };
  const store = await createStore({ name, slug, plan, activateImmediately }, actor);

  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      await fillShop(kit, { ownerId: actor.userId, areSamples: true });
      await SettingsModel.updateOne(
        {},
        {
          country: place.country,
          currency: place.currency,
          currencySymbol: place.symbol,
          timezone: place.timezone,
          deliveryFee: place.deliveryFee,
          freeDeliveryThreshold: place.freeDeliveryFrom,
          // Where nobody pays at the door, the owner fills in an account first. The steps in the admin say so.
          ...(paysAtTheDoor(place.country) ? {} : { cashOnDeliveryEnabled: false, bankTransferEnabled: true }),
          ...(daysToSendBack(place.country) ? { returnDays: daysToSendBack(place.country) } : {}),
          ...(input.phone ? { storePhone: input.phone, "socialLinks.whatsapp": input.phone } : {}),
          ...(input.email ? { storeEmail: input.email, supportEmail: input.email } : {}),
          isStoreActive: false,
          maintenanceMessage: "We open soon. You can look around already."
        }
      );
    });
    // Last, because it sends the email with the password.
    const password = generateTemporaryPassword();
    const { emailed } = await createStoreAdmin(store.id, { ...input.owner, password, staffTier: "owner" }, actor);
    return { store, owner: { email: input.owner.email, password, emailed } };
  } catch (error) {
    await eraseStore(store, actor, "It could not be filled").catch((cause: unknown) => logger.error("Half a store stayed behind", { storeId: store.id, error: cause instanceof Error ? cause.message : String(cause) }));
    throw error;
  }
};
