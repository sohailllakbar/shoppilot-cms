import { randomInt } from "node:crypto";

// The code of a gift card is as good as money, so nobody can guess it: there are 30^12 of them.
// The store knows the same shape (packages/shared/src/giftCode.ts): one box takes discount codes and gift cards.

/** Nothing that looks like something else on paper: no 0 and O, no 1, I and L, no U. */
const signs = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const shape = new RegExp(`^GC([${signs}]{4})([${signs}]{4})([${signs}]{4})$`);

export const makeGiftCode = () => `GC-${[0, 1, 2].map(() => Array.from({ length: 4 }, () => signs[randomInt(signs.length)]).join("")).join("-")}`;

/** "gc 7k2m 9xqp 4htr" is "GC-7K2M-9XQP-4HTR". Anything that cannot be a gift card is null. */
export const readGiftCode = (typed: string) => {
  const parts = shape.exec(typed.toUpperCase().replace(/[^A-Z0-9]/g, ""));
  return parts ? `GC-${parts.slice(1).join("-")}` : null;
};

/** What may be shown to everybody who sees the order. */
export const endOfCode = (code: string) => code.slice(-4);

/** Shoppers type every code into the same box. */
export const sortCodes = ({ couponCode, giftCodes = [] }: { couponCode?: string; giftCodes?: string[] }) => {
  const typed = couponCode ? readGiftCode(couponCode) : null;
  return {
    couponCode: typed ? undefined : couponCode,
    giftCodes: [...new Set([...giftCodes.map((code) => readGiftCode(code) ?? code.trim().toUpperCase()), ...(typed ? [typed] : [])])].filter(Boolean)
  };
};
