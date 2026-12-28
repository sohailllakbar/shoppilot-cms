export const payToKinds = ["bank", "wallet"] as const;

/** One account a shopper can send money to. */
export type PayTo = { kind: (typeof payToKinds)[number]; name: string; title: string; number: string };

/** All accounts in plain words, for emails, messages and older pages: one block for each, then the note. */
export const payToText = (accounts: PayTo[], note: string) => [...accounts.map(({ name, title, number }) => [name, title, number].filter(Boolean).join("\n")), note.trim()].filter(Boolean).join("\n\n");

/** What money on this account is called in the books. */
export const bookedAs = (account?: Pick<PayTo, "kind" | "name"> | null) => {
  if (account?.kind !== "wallet") return { paymentMethod: "bank_transfer", paymentProvider: "bank" } as const;
  const name = account.name.toLowerCase().replace(/[^a-z]/g, "");
  return { paymentMethod: "wallet", paymentProvider: name.includes("easypaisa") ? "easypaisa" : name.includes("jazzcash") ? "jazzcash" : "other" } as const;
};

const inside = (reference: string) => reference.replace(/[^a-z\d]/gi, "");

/** Finds the number of a transfer however it was written: "FT 25-12" is "ft2512". Null for one that is too short to mean anything. */
export const sameReference = (reference: string) => {
  const signs = inside(reference);
  return signs.length < 4 ? null : new RegExp(`^[^a-z\\d]*${signs.split("").join("[^a-z\\d]*")}[^a-z\\d]*$`, "i");
};
