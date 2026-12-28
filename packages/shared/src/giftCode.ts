/** The same shape as in the API (utils/gift-code.ts). With it one box takes discount codes and gift cards. */
export const isGiftCode = (typed: string) => /^GC[2-9A-HJKMNP-TV-Z]{12}$/.test(typed.toUpperCase().replace(/[^A-Z0-9]/g, ""));
