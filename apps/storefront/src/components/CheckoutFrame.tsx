import { ltr, t, tn } from "@shoppilot/shared";
import { Link } from "react-router-dom";
import { shopEmail, type SiteSettings } from "../lib/storefront";
import { BrandLink } from "./BrandLink";
import { useCartCount } from "../lib/bagEvents";
import { LineIcon } from "./LineIcon";

type FrameSettings = SiteSettings & { headerLogoEnabled?: boolean; headerStoreNameEnabled?: boolean; returnPolicyUrl?: string; termsAndConditionsUrl?: string };

export function CheckoutHeader({ settings }: { settings: FrameSettings }) {
  const count = useCartCount();
  return (
    <header className="border-b border-slate-200 bg-page">
      <div className="mx-auto flex min-h-[3.75rem] max-w-[1120px] items-center justify-between gap-4 px-4 sm:px-6 lg:min-h-[4.75rem]">
        <BrandLink settings={{ storeName: settings.storeName || t("Store"), logo: settings.logo ?? "", headerLogoEnabled: settings.headerLogoEnabled ?? true, headerStoreNameEnabled: settings.headerStoreNameEnabled ?? true }} />
        <Link to="/cart" aria-label={`${t("Back to your bag")}, ${tn(count, "{n} item", "{n} items")}`} className="link-quiet shrink-0">
          <LineIcon name="bag" />
          <span>{t("Back to bag")}</span>
        </Link>
      </div>
    </header>
  );
}

/** Help and the rules of the store, without a way to get lost. */
export function CheckoutFooter({ settings }: { settings: FrameSettings }) {
  const email = shopEmail(settings);
  const phone = settings.storePhone?.trim();
  const rules = [
    { label: t("Returns"), href: settings.returnPolicyUrl },
    { label: t("Privacy"), href: settings.privacyPolicyUrl },
    { label: t("Terms"), href: settings.termsAndConditionsUrl }
  ].filter((rule): rule is { label: string; href: string } => Boolean(rule.href));

  return (
    <footer className="border-t border-slate-200 bg-page text-sm text-slate-600">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-1 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
        <p>
          {t("Need help?")}{" "}
          {phone ? <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={help}>{ltr(phone)}</a> : email ? <a href={`mailto:${email}`} className={help}>{email}</a> : <Link to="/contact" className={help}>{t("Contact us")}</Link>}
        </p>
        {rules.length ? (
          <nav aria-label={t("Store rules")} className="flex flex-wrap gap-x-6">
            {rules.map(({ label, href }) => (/^https?:\/\//i.test(href) ? <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="link-quiet">{label}</a> : <Link key={label} to={href} target="_blank" className="link-quiet">{label}</Link>))}
          </nav>
        ) : null}
      </div>
    </footer>
  );
}

const help = "inline-flex min-h-11 items-center text-slate-950 underline underline-offset-4";
