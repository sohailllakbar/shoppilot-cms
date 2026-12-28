import { shopLanguages } from "@shoppilot/shared";
import { useLocation } from "react-router-dom";
import { pageLanguage } from "../lib/language";

/** The same page in the shop's other language. A new page load, because every word on it changes. */
export function LanguageLink({ className }: { className: string }) {
  const { pathname, search } = useLocation();
  const { other } = pageLanguage();
  if (!other) return null;
  return (
    <a href={`${other.prefix && pathname === "/" ? other.prefix : `${other.prefix}${pathname}`}${search}`} hrefLang={other.code} lang={other.code} className={className}>
      {shopLanguages[other.code].name}
    </a>
  );
}
