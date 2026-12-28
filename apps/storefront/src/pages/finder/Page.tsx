import { answersFromText, answersToText, t, tn } from "@shoppilot/shared";
import { useEffect, useRef, useState } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router-dom";
import { EmptyNote } from "../../components/EmptyNote";
import { LineIcon } from "../../components/LineIcon";
import { PageBanner } from "../../components/PageBanner";
import { ProductCard } from "../../components/ProductCard";
import { SetBox } from "../../components/SetBox";
import { requestStorefrontApi, useStoreCurrency } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { FinderLoaderData, FoundProducts, ShopFinder } from "./loader";

export default function FinderPage() {
  const { finder } = useLoaderData() as FinderLoaderData;
  useDocumentMeta({ title: finder?.title ?? t("Find the right one"), description: finder?.text, noindex: !finder });
  if (!finder) {
    return (
      <>
        <PageBanner title={t("Find the right one")} />
        <EmptyNote icon="help" title={t("No questions at the moment")} text={t("Have a look around, or ask us yourself. We are happy to help.")}>
          <Link to="/products" className="btn btn-primary">{t("See all products")}</Link>
          <Link to="/contact" className="link-quiet underline">{t("Ask us")}</Link>
        </EmptyNote>
      </>
    );
  }
  return <Questions finder={finder} />;
}

/**
 * Where somebody is stands in the address, so the back button of the phone goes one question back, and the
 * page with the products can be sent to a friend.
 */
function Questions({ finder }: { finder: ShopFinder }) {
  const [params, setParams] = useSearchParams();
  const count = finder.questions.length;
  const chosen = answersFromText(params.get("a") ?? "", count);
  const at = Math.min(count, Math.max(0, Number(params.get("q") ?? 0) || 0));
  const go = (next: number, answers = chosen) => {
    const a = answersToText(answers);
    // The page that is left keeps what was picked there, for whoever comes back with the back button.
    window.history.replaceState(window.history.state, "", `?${new URLSearchParams({ q: String(at), a })}`);
    setParams({ q: String(next), a });
  };

  if (at >= count) return <Found finder={finder} chosen={chosen} answers={answersToText(chosen)} onChange={() => go(0)} />;

  return (
    <>
      <PageBanner title={finder.title} description={at === 0 ? finder.text : undefined} />
      <div className="mx-auto max-w-2xl px-4 pb-16 sm:px-6 sm:pb-24">
        <div role="progressbar" aria-label={t("How far you are")} aria-valuemin={0} aria-valuemax={count} aria-valuenow={at + 1} aria-valuetext={t("Question {at} of {count}", { at: at + 1, count })} className="h-1 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-brand-ink transition-[width] duration-500" style={{ width: `${((at + 1) / count) * 100}%` }} />
        </div>
        <OneQuestion
          key={at}
          question={finder.questions[at]!}
          number={at + 1}
          count={count}
          chosen={chosen[at] ?? []}
          onBack={at ? () => go(at - 1) : undefined}
          onNext={(answer) => go(at + 1, chosen.map((places, index) => (index === at ? answer : places)))}
        />
      </div>
    </>
  );
}

type OneQuestionProps = { question: ShopFinder["questions"][number]; number: number; count: number; chosen: number[]; onBack?: () => void; onNext: (answer: number[]) => void };

function OneQuestion({ question, number, count, chosen, onBack, onNext }: OneQuestionProps) {
  const [picked, setPicked] = useState(chosen);
  const heading = useRef<HTMLHeadingElement>(null);
  // Whoever listens to the page hears the next question. Not at the first one: the page itself has just opened.
  useEffect(() => {
    if (number > 1) heading.current?.focus({ preventScroll: true });
  }, [number]);

  const choose = (place: number) => {
    if (!question.isMany) return onNext([place]);
    setPicked((before) => (before.includes(place) ? before.filter((other) => other !== place) : [...before, place].sort((one, other) => one - other)));
  };

  return (
    <section aria-labelledby="question" className="pt-6 sm:pt-8">
      <p className="text-center text-sm text-slate-600">{t("Question {number} of {count}", { number, count })}</p>
      <h2 ref={heading} tabIndex={-1} id="question" className="heading mt-2 text-balance text-center text-2xl leading-tight text-slate-950 outline-none sm:text-3xl">{question.text}</h2>
      {question.isMany ? <p className="mt-2 text-center text-[15px] text-slate-600">{t("You can choose more than one.")}</p> : null}
      <ul className={`mt-6 grid gap-2.5 sm:mt-8 sm:gap-3 ${question.answers.length > 3 ? "sm:grid-cols-2" : ""}`}>
        {question.answers.map(({ label }, place) => {
          const isPicked = picked.includes(place);
          return (
            <li key={place}>
              <button type="button" aria-pressed={isPicked} onClick={() => choose(place)} className={`flex min-h-[3.75rem] w-full items-center justify-between gap-3 rounded-control border px-5 py-3 text-start text-base leading-6 text-slate-950 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 ${isPicked ? "border-slate-950 bg-soft" : "border-slate-300 bg-white hover:border-slate-950"}`}>
                {label}
                {question.isMany ? <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${isPicked ? "border-brand bg-brand text-on-brand" : "border-slate-400"}`}>{isPicked ? <LineIcon name="check" className="h-4 w-4" /> : null}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
      {question.isMany ? <button type="button" disabled={!picked.length} onClick={() => onNext(picked)} className="btn btn-primary mt-5 w-full">{t("Next")}</button> : null}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-8">
        {onBack ? <button type="button" onClick={onBack} className="link-quiet underline">{t("Back")}</button> : null}
        <button type="button" onClick={() => onNext([])} className="link-quiet underline">{t("I am not sure")}</button>
      </div>
    </section>
  );
}

function Found({ finder, chosen, answers, onChange }: { finder: ShopFinder; chosen: number[][]; answers: string; onChange: () => void }) {
  const currency = useStoreCurrency();
  const [data, setData] = useState<FoundProducts | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const isRoutine = finder.result === "routine";

  useEffect(() => {
    let alive = true;
    setHasFailed(false);
    requestStorefrontApi<FoundProducts>(`/api/finder/products?answers=${encodeURIComponent(answers)}`)
      .then((response) => alive && setData(response.data ?? { result: "products", found: [] }))
      .catch(() => alive && setHasFailed(true));
    return () => {
      alive = false;
    };
  }, [answers, attempt]);

  const said = finder.questions.flatMap((question, index) => (chosen[index] ?? []).flatMap((place) => question.answers[place]?.label ?? []));
  const change = <button type="button" onClick={onChange} className="link-quiet underline">{t("Change my answers")}</button>;

  return (
    <>
      <PageBanner title={isRoutine ? t("Your routine") : t("These fit you")} current={finder.title}>
        {said.length ? <p className="mt-2 max-w-2xl text-balance text-[15px] leading-6 text-slate-600">{t("You said: {answers}", { answers: said.join(" · ") })}</p> : null}
        {data?.found.length ? <div className="mt-1">{change}</div> : null}
      </PageBanner>
      <div className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 sm:pb-24 lg:px-10">
        {hasFailed ? (
          <EmptyNote icon="alert" title={t("This did not load")} text={t("Your answers are still here.")}>
            <button type="button" onClick={() => setAttempt((number) => number + 1)} className="btn btn-primary">{t("Try again")}</button>
          </EmptyNote>
        ) : !data ? (
          <p role="status" className="py-16 text-center text-[15px] text-slate-600">{t("Looking for what fits…")}</p>
        ) : !data.found.length ? (
          <EmptyNote icon="search" title={t("Nothing fits all of this today")} text={t("Change an answer, or tell us what you need. We are happy to help.")}>
            <button type="button" onClick={onChange} className="btn btn-primary">{t("Change my answers")}</button>
            <Link to="/contact" className="link-quiet underline">{t("Ask us")}</Link>
          </EmptyNote>
        ) : isRoutine ? (
          <div className="mx-auto max-w-2xl">
            <SetBox
              key={answers}
              isPlain
              set={{ _id: "routine", name: data.found.length === 1 ? t("Start with this") : tn(data.found.length, "{n} step", "{n} steps"), percent: null, price: null, products: data.found.map(({ product }) => product) }}
              currency={currency}
              notes={Object.fromEntries(data.found.map(({ label, reasons, product }, index) => [product._id, { above: `${index + 1}. ${label}`, below: reasonsText(reasons) }]))}
            />
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {data.found.map(({ product, reasons }, index) => (
              <li key={product._id}>
                <ProductCard product={product} currency={currency} isFirst={index < 2} />
                {reasons.length ? <p className="mt-2 text-sm leading-5 text-slate-600">{reasonsText(reasons)}</p> : null}
              </li>
            ))}
          </ul>
        )}
        {data?.found.length ? <p className="mt-10 text-center"><Link to="/products" className="link-quiet underline">{t("See all products")}</Link></p> : null}
      </div>
    </>
  );
}

const reasonsText = (reasons: string[]) => (reasons.length ? t("Fits: {reasons}", { reasons: reasons.map((reason) => t(reason)).join(" · ") }) : "");
