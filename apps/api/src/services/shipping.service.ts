import type { QueryFilter, SortOrder } from "mongoose";
import { SettingsModel } from "../models/settings.model.js";
import { ShippingZoneModel, type ShippingZone } from "../models/shippingZone.model.js";
import { countryName, isSameCountry } from "../utils/address.js";
import { ApiError } from "../utils/api-error.js";
import { normalizeCity, quoteDelivery } from "../utils/delivery.js";
import { worldCountries } from "../utils/world.js";
import type {
  ActiveShippingZonesQuery,
  CalculateShippingInput,
  CheckAvailabilityInput,
  CreateShippingZoneInput,
  ListShippingZonesQuery,
  QuoteShippingInput,
  UpdateShippingZoneInput
} from "../validations/shipping.validation.js";

const createSlug = (value: string) =>
  value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const normalizeValue = (value: string) => value.trim().toLowerCase();
const normalizeArray = (values: string[]) => [...new Set(values.map(normalizeValue).filter(Boolean))];
const normalizeCities = (cities: string[]) => [...new Set(cities.map(normalizeCity).filter(Boolean))];
/** What the store keeps to itself; the public shipping addresses must not show it. */
const internalFields = "-notes -courierPartner -createdBy -updatedBy";
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ensureSlugIsUnique = async (slug: string, zoneId?: string) => {
  const existingZone = await ShippingZoneModel.exists({
    ...(zoneId ? { _id: { $ne: zoneId } } : {}),
    slug
  });
  if (existingZone) throw new ApiError(409, "Shipping zone slug already exists");
};

type Places = { cities?: string[]; countries?: string[] };

const ensurePlacesDoNotConflict = async ({ cities = [], countries = [] }: Places, zoneId?: string) => {
  const others = { ...(zoneId ? { _id: { $ne: zoneId } } : {}), isActive: true };
  if (cities.length && (await ShippingZoneModel.exists({ ...others, cities: { $in: normalizeCities(cities) } }))) throw new ApiError(409, "One or more cities already exist in another active shipping zone");
  const taken = countries.length ? await ShippingZoneModel.findOne({ ...others, countries: { $in: countries } }).select("name countries").lean() : null;
  if (taken) throw new ApiError(409, `${taken.countries.find((country) => countries.includes(country))} is already in “${taken.name}”`);
};

const homeCountry = async () => countryName((await SettingsModel.findOne({}).select("country").lean())?.country ?? "");

const ensureIsAbroad = async (countries: string[] = []) => {
  if (!countries.length) return;
  const home = await homeCountry();
  if (countries.some((country) => isSameCountry(country, home))) throw new ApiError(400, `${home} is your own country. Its price is in your store settings.`);
};

const preparePayload = (input: CreateShippingZoneInput | UpdateShippingZoneInput) => ({
  ...input,
  ...(input.slug ? { slug: createSlug(input.slug) } : {}),
  ...(input.cities ? { cities: normalizeCities(input.cities) } : {}),
  ...(input.countries ? { countries: [...new Set(input.countries)] } : {}),
  ...(input.postalCodes ? { postalCodes: normalizeArray(input.postalCodes) } : {}),
  ...(input.country ? { country: input.country.trim() } : {}),
  ...(input.province ? { province: input.province.trim() } : {})
});

const buildZoneFilter = (query: ListShippingZonesQuery): QueryFilter<ShippingZone> => {
  const filter: QueryFilter<ShippingZone> = {};
  if (query.country) filter.country = new RegExp(escapeRegex(query.country), "i");
  if (query.province) filter.province = new RegExp(escapeRegex(query.province), "i");
  if (query.city) filter.cities = normalizeValue(query.city);
  if (typeof query.isActive === "boolean") filter.isActive = query.isActive;
  if (typeof query.supportsCOD === "boolean") filter.supportsCOD = query.supportsCOD;
  if (typeof query.supportsExpressDelivery === "boolean") filter.supportsExpressDelivery = query.supportsExpressDelivery;
  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { name: searchPattern },
      { slug: searchPattern },
      { description: searchPattern },
      { country: searchPattern },
      { province: searchPattern },
      { cities: searchPattern },
      { countries: searchPattern },
      { postalCodes: searchPattern },
      { courierPartner: searchPattern }
    ];
  }
  return filter;
};

const buildZoneSort = (query: ListShippingZonesQuery): Record<string, SortOrder> => ({
  [query.sortBy]: query.sortOrder === "asc" ? 1 : -1,
  createdAt: -1
});

const getSummary = async () => {
  const [total, active, inactive, codSupported, expressSupported] = await Promise.all([
    ShippingZoneModel.countDocuments(),
    ShippingZoneModel.countDocuments({ isActive: true }),
    ShippingZoneModel.countDocuments({ isActive: false }),
    ShippingZoneModel.countDocuments({ supportsCOD: true }),
    ShippingZoneModel.countDocuments({ supportsExpressDelivery: true })
  ]);
  return { total, active, inactive, codSupported, expressSupported };
};

export const findZoneByCity = async (city: string, country?: string, postalCode?: string) => {
  const wanted = countryName(country ?? "");
  if (wanted && !isSameCountry(wanted, await homeCountry())) return ShippingZoneModel.findOne({ isActive: true, countries: wanted }).select(internalFields).sort({ sortOrder: 1, createdAt: -1 });
  const filter: QueryFilter<ShippingZone> = {
    isActive: true,
    cities: normalizeCity(city)
  };
  const zones = await ShippingZoneModel.find(filter).select(internalFields).sort({ sortOrder: 1, createdAt: -1 });
  if (!postalCode) return zones[0] ?? null;
  return zones.find((zone) => !zone.postalCodes.length || zone.postalCodes.includes(normalizeValue(postalCode))) ?? null;
};

export const createShippingZone = async (input: CreateShippingZoneInput, userId: string) => {
  const slug = createSlug(input.slug ?? input.name);
  await ensureSlugIsUnique(slug);
  await ensureIsAbroad(input.countries);
  if (input.isActive ?? true) await ensurePlacesDoNotConflict(input);
  const zone = await ShippingZoneModel.create({ ...preparePayload(input), supportsCOD: input.supportsCOD ?? !input.countries.length, slug, createdBy: userId, updatedBy: userId });
  return zone;
};

export const listShippingZones = async (query: ListShippingZonesQuery) => {
  const filter = buildZoneFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [zones, total, summary, home] = await Promise.all([
    ShippingZoneModel.find(filter).sort(buildZoneSort(query)).skip(skip).limit(query.limit),
    ShippingZoneModel.countDocuments(filter),
    getSummary(),
    homeCountry()
  ]);
  return {
    zones,
    pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
    summary,
    /** The other countries that an owner can choose from. */
    countries: worldCountries.filter((country) => !isSameCountry(country, home))
  };
};

export const listActiveShippingZones = async (query: ActiveShippingZonesQuery) => {
  const filter: QueryFilter<ShippingZone> = { isActive: true };
  if (query.city) filter.cities = normalizeValue(query.city);
  if (query.country) filter.country = new RegExp(escapeRegex(query.country), "i");
  if (query.province) filter.province = new RegExp(escapeRegex(query.province), "i");
  const zones = await ShippingZoneModel.find(filter).select(internalFields).sort({ sortOrder: 1, createdAt: -1 });
  return { zones };
};

export const getShippingZoneById = async (id: string) => {
  const zone = await ShippingZoneModel.findById(id);
  if (!zone) throw new ApiError(404, "Shipping zone not found");
  return zone;
};

export const updateShippingZone = async (id: string, input: UpdateShippingZoneInput, userId: string) => {
  const existingZone = await getShippingZoneById(id);
  if (input.slug) await ensureSlugIsUnique(createSlug(input.slug), id);
  const nextIsActive = input.isActive ?? existingZone.isActive;
  const next = { cities: input.cities ?? existingZone.cities, countries: input.countries ?? existingZone.countries };
  if (!next.cities.length === !next.countries.length) throw new ApiError(400, next.cities.length ? "Cities are at home. Please make another area for other countries." : "At least one city is required");
  await ensureIsAbroad(input.countries);
  if (nextIsActive && (input.cities || input.countries || !existingZone.isActive)) await ensurePlacesDoNotConflict(next, id);
  const zone = await ShippingZoneModel.findByIdAndUpdate(id, { ...preparePayload(input), updatedBy: userId }, { returnDocument: "after", runValidators: true });
  if (!zone) throw new ApiError(404, "Shipping zone not found");
  return zone;
};

export const updateShippingZoneStatus = async (id: string, isActive: boolean, userId: string) => {
  const zone = await getShippingZoneById(id);
  if (isActive) await ensurePlacesDoNotConflict(zone, id);
  zone.set({ isActive, updatedBy: userId });
  await zone.save();
  return zone;
};

export const deleteShippingZone = async (id: string) => {
  const zone = await ShippingZoneModel.findByIdAndDelete(id);
  if (!zone) throw new ApiError(404, "Shipping zone not found");
};

export const checkDeliveryAvailability = async (input: CheckAvailabilityInput) => {
  const zone = await findZoneByCity(input.city, input.country, input.postalCode);
  if (!zone) return { available: false, zone: null };
  return {
    available: true,
    zone,
    supportsCOD: zone.supportsCOD,
    supportsOnlinePayment: zone.supportsOnlinePayment,
    supportsExpressDelivery: zone.supportsExpressDelivery,
    estimatedDeliveryDays: zone.estimatedDeliveryDays
  };
};

export const calculateShippingFee = async (input: CalculateShippingInput) => {
  const zone = await findZoneByCity(input.city, input.country, input.postalCode);
  if (!zone) throw new ApiError(404, "Delivery is not available for this location");
  if (input.subtotal < zone.minOrderAmount) throw new ApiError(400, `Minimum order amount required is ${zone.minOrderAmount}`);
  if (zone.maxOrderAmount && input.subtotal > zone.maxOrderAmount) throw new ApiError(400, `Maximum order amount allowed is ${zone.maxOrderAmount}`);
  if (input.paymentMethod === "cod" && !zone.supportsCOD) throw new ApiError(400, "Cash on delivery is not available for this location");
  if (input.paymentMethod === "online" && !zone.supportsOnlinePayment) throw new ApiError(400, "Online payment is not available for this location");
  if (input.deliveryType === "express" && !zone.supportsExpressDelivery) throw new ApiError(400, "Express delivery is not available for this location");
  const standardFree = input.deliveryType === "standard" && zone.freeShippingThreshold > 0 && input.subtotal >= zone.freeShippingThreshold;
  const shippingFee = standardFree ? 0 : input.deliveryType === "express" ? zone.expressShippingFee || zone.baseShippingFee : zone.baseShippingFee;
  return {
    zone,
    subtotal: input.subtotal,
    shippingFee,
    isFreeShipping: standardFree,
    freeShippingThreshold: zone.freeShippingThreshold,
    remainingForFreeShipping: zone.freeShippingThreshold > 0 ? Math.max(zone.freeShippingThreshold - input.subtotal, 0) : 0,
    paymentMethod: input.paymentMethod,
    deliveryType: input.deliveryType,
    estimatedDeliveryDays: zone.estimatedDeliveryDays,
    minDeliveryDays: zone.minDeliveryDays,
    maxDeliveryDays: zone.maxDeliveryDays,
    expressDeliveryDays: input.deliveryType === "express" ? zone.expressDeliveryDays : undefined
  };
};

export const readDeliveryRules = async () => {
  const [settings, zones] = await Promise.all([
    SettingsModel.findOne({}).lean(),
    ShippingZoneModel.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 }).lean()
  ]);
  return { settings, zones };
};

/** Exactly what checkout would charge, for the tester on the admin's Delivery page. */
export const quoteShipping = async (input: QuoteShippingInput) => quoteDelivery({ ...(await readDeliveryRules()), ...input });

export const getShippingZoneByCity = async (city: string) => {
  const zone = await findZoneByCity(city);
  if (!zone) throw new ApiError(404, "Shipping zone not found for this city");
  return zone;
};
