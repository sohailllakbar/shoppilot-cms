import { t } from "@shoppilot/shared";
import { Link, useLoaderData } from "react-router-dom";
import { EmptyNote } from "../../components/EmptyNote";
import { PageBanner } from "../../components/PageBanner";
import { SetBox } from "../../components/SetBox";
import { useStoreCurrency } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { SetsLoaderData } from "./loader";

export default function SetsPage() {
  const { sets } = useLoaderData() as SetsLoaderData;
  const currency = useStoreCurrency();
  useDocumentMeta({ title: t("Sets"), noindex: !sets.length });

  return (
    <>
      <PageBanner title={t("Sets")} description={sets.length ? t("They belong together, and they cost less together.") : undefined} />
      <div className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 sm:pb-24 lg:px-10">
        {sets.length ? (
          <ul className="flex flex-wrap justify-center gap-5 md:gap-6">
            {sets.map((set) => <li key={set._id} className="w-full md:w-[calc(50%-0.75rem)] xl:w-[calc((100%-3rem)/3)]"><SetBox set={set} currency={currency} isLarge /></li>)}
          </ul>
        ) : (
          <EmptyNote icon="bag" title={t("No sets at the moment")} text={t("Have a look at the products one by one.")}>
            <Link to="/products" className="btn btn-primary">{t("See all products")}</Link>
          </EmptyNote>
        )}
      </div>
    </>
  );
}
