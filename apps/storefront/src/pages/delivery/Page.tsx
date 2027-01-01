import { abroadRates, deliveryRates, ownWords, paymentWords, returnsSummary, t } from "@shoppilot/shared";
import type { ReactNode } from "react";
import { Link, useLoaderData } from "react-router-dom";
import { DeliveryRates } from "../../components/DeliveryRates";
import { LineIcon, type LineIconName } from "../../components/LineIcon";
import { PageBanner } from "../../components/PageBanner";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { DeliveryLoaderData } from "./loader";
import { Say } from "../../components/Say";

/** What delivery costs, how to pay and how to return, straight from the store's settings: the same as checkout does. */
export default function DeliveryPage() {
  useDocumentMeta({ title: t("Delivery"), description: t("What delivery costs, how you can pay and how to follow your order.") });
  const { settings, zones } = useLoaderData() as DeliveryLoaderData;
  const words = ownWords(settings.productPageShippingInfoText);
  const payments = paymentWords(settings);
  const returnDays = settings.returnDays ?? 0;

  return (
    <article className="bg-page">
      <PageBanner title={t("Delivery")} description={t("What it costs, how you pay, and how to follow your order.")} />
      <div className="mx-auto max-w-2xl divide-y divide-slate-200 px-4 pb-14 sm:px-6 sm:pb-20">
        <Part icon="truck" title={t("What it costs")}>
          <DeliveryRates rates={deliveryRates(settings, zones)} abroad={abroadRates(settings, zones)} home={settings.country} currency={settings.currencySymbol || settings.currency || ""} />
          {words ? <p className="whitespace-pre-line">{words}</p> : null}
        </Part>
        {payments ? <Part icon="cash" title={t("How you can pay")}><p>{t("{payments}. You choose at checkout.", { payments })}</p></Part> : null}
        {returnDays > 0 || settings.returnPolicyUrl ? (
          <Part icon="returns" title={t("Returns and exchanges")}>
            {returnDays > 0 ? <p>{returnsSummary(returnDays)} <Say text="Ask for it on the page {page}." parts={{ page: <TextLink to="/track-order">{t("Track your order")}</TextLink> }} /></p> : null}
            {settings.returnPolicyUrl ? <p><TextLink to={settings.returnPolicyUrl}>{t("Read the return policy")}</TextLink></p> : null}
          </Part>
        ) : null}
        <Part icon="parcel" title={t("Where is my order?")}>
          <p><Say text="See it any time on the page {page}." parts={{ page: <TextLink to="/track-order">{t("Track your order")}</TextLink> }} /> {t("Something else?")} <TextLink to="/contact">{t("Ask us")}</TextLink>.</p>
        </Part>
      </div>
    </article>
  );
}

function Part({ icon, title, children }: { icon: LineIconName; title: string; children: ReactNode }) {
  return (
    <section className="flex gap-4 py-7 sm:gap-6 sm:py-9">
      <LineIcon name={icon} className="mt-0.5 h-6 w-6 shrink-0 text-slate-700" />
      <div className="min-w-0 flex-1">
        <h2 className="heading text-xl">{title}</h2>
        <div className="mt-2.5 space-y-3 text-base leading-7 text-slate-600">{children}</div>
      </div>
    </section>
  );
}

function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="text-slate-950 underline underline-offset-4">{children}</Link>;
}
