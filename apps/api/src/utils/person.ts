/**
 * Who an order belongs to. In the store everybody gives an email. By phone nobody spells one out, so such an
 * order carries `person`: the email of an earlier order with the same phone, or else the phone's last ten digits.
 */
export const personKey = { $ifNull: ["$person", "$customerEmail"] };

/** All orders of one person, by an email or by the digits of a phone. */
export const ordersOfPerson = (key: string) => ({ $or: [{ customerEmail: key }, { person: key }] });

/** Orders of people the shop knows. A sale at the counter can be nobody's. */
export const ordersOfSomebody = { $or: [{ customerEmail: { $gt: "" } }, { person: { $gt: "" } }] };

export const isEmailKey = (key: string) => key.includes("@");

/** "House 5, Street 2, Lahore" as an address and a city, for orders older than the field `city`. */
export const splitAddress = (address: string, city = "") => {
  const text = address.trim();
  if (city) return { address: text.toLowerCase().endsWith(`, ${city.toLowerCase()}`) ? text.slice(0, -city.length - 2).trim() : text, city };
  const at = text.lastIndexOf(",");
  const last = text.slice(at + 1).trim();
  // A house number or a long description of the way is no city.
  return at > 0 && /^[\p{L}\p{M} .'-]{2,40}$/u.test(last) ? { address: text.slice(0, at).trim(), city: last } : { address: text, city: "" };
};
