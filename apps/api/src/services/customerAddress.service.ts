import { Types } from "mongoose";
import { UserModel, type SavedAddress } from "../models/user.model.js";
import { addressFormOf, addressText, countryName, isSameCountry, phoneMistakes, readAddress } from "../utils/address.js";
import { ApiError } from "../utils/api-error.js";
import { deliveryCountries, notSentTo } from "../utils/delivery.js";
import type { SaveAddressInput } from "../validations/customer.validation.js";
import { readDeliveryRules } from "./shipping.service.js";

/** Where a shopper with an account has things sent. The first one is filled in at the checkout. */
export const mostAddresses = 10;

const readCountries = async () => deliveryCountries(await readDeliveryRules());
/** What the shop calls the country. Nothing when nothing is sent there. */
const findCountry = (countries: string[], wanted?: string) => (wanted ? countries.find((country) => isSameCountry(country, wanted)) : countries[0]);

const read = async (userId: string) => {
  const user = await UserModel.findById(userId).select("+addresses");
  if (!user) throw new ApiError(404, "Account not found");
  return user;
};

const shown = (home: string) => ({ _id, name, phone, ...parts }: SavedAddress) => {
  const { street, city, region, postcode, addressCode, country } = parts;
  return { id: String(_id), name, phone, street, city, region, postcode, addressCode, country, text: addressText({ street, city, region, postcode, addressCode, country }, country ? home : "") };
};

const answer = async (addresses: SavedAddress[], country?: string) => {
  const countries = await readCountries();
  return {
    addresses: addresses.map(shown(countries[0]!)),
    /** All that the shop sends to, its own first. */
    countries,
    /** The fields an address has in the country that was asked for, or else in that of the shop. */
    form: addressFormOf(findCountry(countries, country) ?? countries[0]!)
  };
};

const plain = (list: SavedAddress[] | undefined): SavedAddress[] => JSON.parse(JSON.stringify(list ?? [])) as SavedAddress[];

const checked = async ({ customerName, customerPhone, ...typed }: SaveAddressInput) => {
  const countries = await readCountries();
  const country = findCountry(countries, typed.country);
  if (country === undefined) {
    const message = notSentTo(countryName(typed.country ?? ""));
    throw new ApiError(400, message, [{ field: "country", message }]);
  }
  const { address, mistakes: wrongParts } = readAddress(country, typed);
  const mistakes = [...(isSameCountry(country, countries[0]!) ? [] : phoneMistakes(customerPhone)), ...wrongParts];
  if (mistakes.length) throw new ApiError(400, mistakes[0]!.message, mistakes);
  return { name: customerName, phone: customerPhone, ...address };
};

const isSame = (one: Omit<SavedAddress, "_id">, other: Omit<SavedAddress, "_id">) =>
  (["name", "phone", "street", "city", "region", "postcode", "addressCode", "country"] as const).every((part) => (one[part] ?? "").trim().toLowerCase() === (other[part] ?? "").trim().toLowerCase());

export const listAddresses = async (userId: string, country?: string) => answer(plain((await read(userId)).addresses), country);

/** Puts an address first. The same one twice is kept once. */
export const addAddress = async (userId: string, input: SaveAddressInput, { isFull = "refuse" }: { isFull?: "refuse" | "forget the oldest" } = {}) => {
  const [user, address] = await Promise.all([read(userId), checked(input)]);
  const others = plain(user.addresses).filter((each) => !isSame(each, address));
  if (others.length >= mostAddresses && isFull === "refuse") throw new ApiError(400, `You can keep ${mostAddresses} addresses. Please take one away first.`);
  user.addresses = [{ _id: new Types.ObjectId(), ...address }, ...others].slice(0, mostAddresses);
  await user.save();
  return answer(plain(user.addresses));
};

export const changeAddress = async (userId: string, id: string, { isFirst, ...input }: SaveAddressInput & { isFirst?: boolean }) => {
  const [user, address] = await Promise.all([read(userId), checked(input)]);
  const addresses = plain(user.addresses);
  const at = addresses.findIndex((each) => String(each._id) === id);
  if (at < 0) throw new ApiError(404, "This address is not there anymore");
  const changed = { ...addresses[at]!, ...address };
  user.addresses = isFirst ? [changed, ...addresses.filter((_, index) => index !== at)] : addresses.map((each, index) => (index === at ? changed : each));
  await user.save();
  return answer(plain(user.addresses));
};

export const removeAddress = async (userId: string, id: string) => {
  const user = await read(userId);
  user.addresses = plain(user.addresses).filter((each) => String(each._id) !== id);
  await user.save();
  return answer(plain(user.addresses));
};
