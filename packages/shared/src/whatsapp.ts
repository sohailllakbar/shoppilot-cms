// Country code and the length of a phone number without it, by the currency a store sells in.
const phoneByCurrency: Record<string, { code: string; length: number }> = {
  PKR: { code: "92", length: 10 },
  INR: { code: "91", length: 10 },
  BDT: { code: "880", length: 10 },
  AED: { code: "971", length: 9 },
  SAR: { code: "966", length: 9 },
  GBP: { code: "44", length: 10 },
  USD: { code: "1", length: 10 },
  CAD: { code: "1", length: 10 }
};

/** WhatsApp needs the country code. People write 0300 1234567, so it is added from the store's currency. */
export const whatsappNumber = (value: string | null | undefined, currency?: string | null): string => {
  const typed = value?.trim() ?? "";
  if (!/^[\d\s+().-]+$/.test(typed)) return "";
  let digits = typed.replace(/\D/g, "");
  if (typed.startsWith("+")) {
    // "+92 (0)300 …" is often written with the 0 that is only for calls inside the country.
    digits = typed.replace(/\(0\)/, "").replace(/\D/g, "");
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else {
    const country = phoneByCurrency[currency?.trim().toUpperCase() ?? ""];
    const local = digits.replace(/^0/, "");
    if (country && local.length === country.length) digits = country.code + local;
    else if (digits.startsWith("0")) return "";
  }
  return digits.length >= 10 && digits.length <= 15 ? digits : "";
};

/**
 * A link that opens WhatsApp, with `text` typed in and ready to send. `value` is a phone number or a
 * link the owner pasted. Empty when it is neither, so a broken link is never shown.
 */
export const whatsappLink = (value: string | null | undefined, options: { currency?: string | null; text?: string } = {}): string => {
  const typed = value?.trim() ?? "";
  let number = "";
  if (/^(https?:\/\/)?(www\.)?(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|whatsapp\.com)\//i.test(typed)) {
    const link = /^https?:/i.test(typed) ? typed : `https://${typed}`;
    number = link.match(/wa\.me\/\+?(\d{10,15})(?:[/?#]|$)/i)?.[1] ?? link.match(/[?&]phone=(?:\+|%2B)?(\d{10,15})/i)?.[1] ?? "";
    // A group or channel link has no number, and cannot carry a message.
    if (!number) return link;
  } else {
    number = whatsappNumber(typed, options.currency);
  }
  if (!number) return "";
  return `https://wa.me/${number}${options.text ? `?text=${encodeURIComponent(options.text)}` : ""}`;
};
