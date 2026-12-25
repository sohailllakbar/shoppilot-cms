import { Link } from "react-router-dom";
import type { SiteSettings } from "../lib/storefront";
import { useDocumentMeta } from "../lib/useDocumentMeta";
import { logoSource } from "./StorePhoto";

const isRealEmail = (email?: string) => Boolean(email) && !/@example\.com$/i.test(email ?? "");

/** Replaces the whole storefront while the owner has closed the website in Settings. */
export function StoreClosed({ settings, message }: { settings: SiteSettings; message: string }) {
  useDocumentMeta({ title: "Back soon" });
  const email = [settings.supportEmail, settings.storeEmail].find(isRealEmail);
  const phone = settings.storePhone?.trim();
  const contactLink = "inline-flex min-h-12 items-center justify-center rounded-full border border-brand-ink px-6 text-base font-semibold text-brand-ink transition hover:bg-brand hover:text-on-brand";

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-white px-6 py-16 text-center text-slate-950">
      {settings.logo ? (
        <img src={logoSource(settings.logo)} alt={settings.storeName ?? ""} className="h-16 w-auto max-w-[220px] object-contain" />
      ) : (
        <p className="text-xl font-semibold tracking-tight">{settings.storeName}</p>
      )}
      <h1 className="mt-10 text-3xl font-semibold tracking-tight sm:text-5xl">We will be back soon</h1>
      <p className="mt-5 max-w-lg whitespace-pre-line text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">{message}</p>
      {phone || email ? (
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          {phone ? <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={contactLink}>Call {phone}</a> : null}
          {email ? <a href={`mailto:${email}`} className={contactLink}>Email us</a> : null}
        </div>
      ) : null}
    </main>
  );
}

/** Shown on every page while customers may look around but not order. */
export function OrdersPausedBar({ message }: { message: string }) {
  return (
    <p role="status" className="bg-amber-100 px-4 py-3 text-center text-sm font-medium leading-6 text-amber-950">
      <strong className="font-bold">Ordering is paused.</strong> {message}
    </p>
  );
}

/** Takes the place of the checkout form while ordering is paused. */
export function CheckoutPaused({ message }: { message: string }) {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-md px-4 py-16 text-center sm:py-24">
        <h1 className="text-2xl font-semibold text-slate-950">Ordering is paused</h1>
        <p className="mt-3 whitespace-pre-line text-base leading-7 text-slate-600">{message}</p>
        <p className="mt-3 text-base leading-7 text-slate-600">Your bag is saved for when we are back.</p>
        <Link to="/products" className="mt-8 inline-flex min-h-14 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover">Keep looking</Link>
        <Link to="/cart" className="mt-3 flex min-h-11 items-center justify-center text-sm font-semibold text-slate-600 underline underline-offset-4">Back to bag</Link>
      </div>
    </div>
  );
}
