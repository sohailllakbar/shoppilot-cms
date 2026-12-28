import type { ShopLanguage } from "@shoppilot/shared";
import { toStoreDay } from "../lib/storeDay";
import { useStoreSettings } from "../lib/useMoney";

const dayIn: Record<ShopLanguage, string> = { en: "en-GB", ur: "ur-PK-u-nu-latn", ar: "ar-u-nu-latn" };

/** "31 Dec 2027", as the clock of the store has it. With a language the whole word, for a message to a shopper. */
export const useStoreDay = () => {
  const timeZone = useStoreSettings()?.timezone;
  return (value: string, language?: ShopLanguage) => new Intl.DateTimeFormat(dayIn[language ?? "en"], { day: "numeric", month: language ? "long" : "short", year: "numeric" }).format(new Date(`${toStoreDay(value, timeZone)}T12:00:00`));
};
