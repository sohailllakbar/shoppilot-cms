import { getCustomerToken, requestStorefrontApi } from "./storefront";

// What the API says about addresses in the country of the shop (apps/api/src/utils/address.ts).

export type AddressField = { label: string; isRequired: boolean; hint?: string; example?: string; choices?: Array<[kept: string, shown: string]> };
export type AddressForm = { country: string; street: string; city: string | null; region: AddressField | null; postcode: AddressField | null; code: AddressField | null; isPostcodeFirst: boolean };

/** The typed parts, under the names that the API uses. */
export type AddressValues = { shippingAddress: string; city: string; region: string; postcode: string; addressCode: string };
export type Receiver = AddressValues & { customerName: string; customerPhone: string };

export type SavedAddress = { id: string; name: string; phone: string; street: string; city: string; region: string; postcode: string; addressCode: string; country: string; text: string };
export type AddressBook = { addresses: SavedAddress[]; form: AddressForm };

/** Until the API has answered. */
export const plainForm: AddressForm = { country: "", street: "House number, street and area", city: "City", region: null, postcode: null, code: null, isPostcodeFirst: false };
export const emptyReceiver: Receiver = { customerName: "", customerPhone: "", shippingAddress: "", city: "", region: "", postcode: "", addressCode: "" };

export const receiverOf = ({ name, phone, street, city, region, postcode, addressCode }: SavedAddress): Receiver => ({ customerName: name, customerPhone: phone, shippingAddress: street, city, region, postcode, addressCode });

const place = "/api/customers/me/addresses";
const ask = async (path: string, method?: string, body?: object) => (await requestStorefrontApi<AddressBook>(path, { ...(method ? { method } : {}), ...(body ? { body: JSON.stringify(body) } : {}) }, getCustomerToken())).data!;

export const readAddresses = () => ask(place);
export const saveAddress = (receiver: Receiver, id = "", isFirst = false) => (id ? ask(`${place}/${id}`, "PUT", { ...receiver, isFirst }) : ask(place, "POST", receiver));
export const removeAddress = (id: string) => ask(`${place}/${id}`, "DELETE");
