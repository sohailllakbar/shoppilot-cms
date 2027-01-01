import { Types } from "mongoose";
import { SettingsModel } from "../models/settings.model.js";
import { UserModel, type SavedAddress } from "../models/user.model.js";
import { addressFormOf, addressText, readAddress } from "../utils/address.js";
import { ApiError } from "../utils/api-error.js";
import type { SaveAddressInput } from "../validations/customer.validation.js";

/** Where a shopper with an account has things sent. The first one is filled in at the checkout. */
export const mostAddresses = 10;

const shopCountry = async () => (await SettingsModel.findOne({}).select("country").lean())?.country ?? "";

const read = async (userId: string) => {
  const user = await UserModel.findById(userId).select("+addresses");
  if (!user) throw new ApiError(404, "Account not found");
  return user;
};

const shown = ({ _id, name, phone, ...parts }: SavedAddress) => {
  const { street, city, region, postcode, addressCode, country } = parts;
  return { id: String(_id), name, phone, street, city, region, postcode, addressCode, country, text: addressText({ street, city, region, postcode, addressCode, country }) };
};

const answer = async (addresses: SavedAddress[]) => ({
  addresses: addresses.map(shown),
  /** The fields an address has in the country of the shop. */
  form: addressFormOf(await shopCountry())
});

const plain = (list: SavedAddress[] | undefined): SavedAddress[] => JSON.parse(JSON.stringify(list ?? [])) as SavedAddress[];

const checked = async ({ customerName, customerPhone, ...typed }: SaveAddressInput) => {
  const { address, mistakes } = readAddress(await shopCountry(), typed);
  if (mistakes.length) throw new ApiError(400, mistakes[0]!.message, mistakes);
  return { name: customerName, phone: customerPhone, ...address };
};

const isSame = (one: Omit<SavedAddress, "_id">, other: Omit<SavedAddress, "_id">) =>
  (["name", "phone", "street", "city", "region", "postcode", "addressCode", "country"] as const).every((part) => (one[part] ?? "").trim().toLowerCase() === (other[part] ?? "").trim().toLowerCase());

export const listAddresses = async (userId: string) => answer(plain((await read(userId)).addresses));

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
