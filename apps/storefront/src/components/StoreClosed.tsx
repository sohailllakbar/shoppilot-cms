import { ltr, t } from "@shoppilot/shared";
import { Link } from "react-router-dom";
import { shopEmail, type SiteSettings } from "../lib/storefront";
import { useDocumentMeta } from "../lib/useDocumentMeta";
import { EmptyNote } from "./EmptyNote";
import { logoSource } from "./StorePhoto";

/** Replaces the whole storefront while the owner has closed the website in Settings. */
export function StoreClosed({ settings, message }: { settings: SiteSettings; message: string }) {
  useDocumentMeta({ title: t("Back soon") });
  const email = shopEmail(settings);
  const phone = settings.storePhone?.trim();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-page px-6 py-16 text-center text-slate-950">
      {settings.logo ? (
        <img src={logoSource(settings.logo)} alt={settings.storeName ?? ""} className="h-16 w-auto max-w-[220px] object-contain" />
      ) : (
        <p className="heading text-2xl">{settings.storeName}</p>
      )}
      <h1 className="heading mt-10 text-[2rem] leading-tight sm:text-5xl">{t("We will be back soon")}</h1>
      <p className="mt-5 max-w-lg whitespace-pre-line text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">{message}</p>
      {phone || email ? (
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          {phone ? <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="btn btn-outline">{t("Call {phone}", { phone: ltr(phone) })}</a> : null}
          {email ? <a href={`mailto:${email}`} className="btn btn-outline">{t("Email us")}</a> : null}
        </div>
      ) : null}
    </main>
  );
}

/** Shown on every page while customers may look around but not order. */
export function OrdersPausedBar({ message }: { message: string }) {
  return (
    <p role="status" className="bg-amber-100 px-4 py-3 text-center text-sm font-medium leading-6 text-amber-950">
      <strong className="font-semibold">{t("Ordering is paused.")}</strong> {message}
    </p>
  );
}

/** Takes the place of the checkout form while ordering is paused. */
export function CheckoutPaused({ message }: { message: string }) {
  return (
    <EmptyNote level={1} icon="bag" title={t("Ordering is paused")} text={t("{message} Your bag is saved for when we are back.", { message })}>
      <Link to="/products" className="btn btn-primary">{t("Keep looking")}</Link>
      <Link to="/cart" className="link-quiet underline">{t("Back to the bag")}</Link>
    </EmptyNote>
  );
}
