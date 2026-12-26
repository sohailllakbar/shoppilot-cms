import { deliveryRates, ownWords, paymentOptions } from "@shoppilot/shared";
import type { ReactNode } from "react";
import { Link, useLoaderData } from "react-router-dom";
import { DeliveryRates } from "../../components/DeliveryRates";
import { PageBanner } from "../../components/PageBanner";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { DeliveryLoaderData } from "./loader";

/** What delivery costs, how to pay and how to return, straight from the store's settings: the same as checkout does. */
export default function DeliveryPage() {
  useDocumentMeta({ title: "Delivery", description: "What delivery costs, how you can pay and how to follow your order." });
  const { settings, zones } = useLoaderData() as DeliveryLoaderData;
  const words = ownWords(settings.productPageShippingInfoText);
  const payments = paymentOptions(settings).map((method) => method.label);
  const returnDays = settings.returnDays ?? 0;

  return (
    <article className="bg-white">
      <PageBanner title="Delivery" />
      <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6 sm:py-8">
        <Part title="What it costs">
          <DeliveryRates rates={deliveryRates(settings, zones)} currency={settings.currencySymbol || settings.currency || ""} />
          {words ? <p className="whitespace-pre-line">{words}</p> : null}
        </Part>
        {payments.length ? <Part title="How you can pay"><p>{payments.join(" or ")}. You choose at checkout.</p></Part> : null}
        {returnDays > 0 || settings.returnPolicyUrl ? (
          <Part title="Returns and exchanges">
            {returnDays > 0 ? <p>You can ask for a return or an exchange within {returnDays} {returnDays === 1 ? "day" : "days"} after delivery, on the page <TextLink to="/track-order">Track your order</TextLink>.</p> : null}
            {settings.returnPolicyUrl ? <p><TextLink to={settings.returnPolicyUrl}>Read the return policy</TextLink></p> : null}
          </Part>
        ) : null}
        <Part title="Where is my order?">
          <p>See it any time on the page <TextLink to="/track-order">Track your order</TextLink>. Something else? <TextLink to="/contact">Ask us</TextLink>.</p>
        </Part>
      </div>
    </article>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="py-5 sm:py-6">
      <h2 className="text-lg font-semibold text-slate-950 sm:text-xl">{title}</h2>
      <div className="mt-3 space-y-3 text-base leading-7 text-slate-600">{children}</div>
    </section>
  );
}

function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="font-semibold text-slate-950 underline underline-offset-4">{children}</Link>;
}
