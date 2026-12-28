import { joinWords, skinQuestions, skinTypeOf, t } from "@shoppilot/shared";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Sheet } from "../Sheet";

const kinds = (names: string[]) => joinWords(names.map((name) => t(name).toLowerCase()));

/** Three questions, one answer, and whether this product fits. */
export function SkinTypeDialog({ goodFor, onClose }: { /** What the owner says about this product, such as "Dry". */ goodFor: string[]; onClose: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const types = skinTypeOf(answers);
  const suits = (type: string) => goodFor.some((name) => /\ball\b/i.test(name) || name.toLowerCase() === type.toLowerCase());
  const fits = types?.filter(suits) ?? [];

  return (
    <Sheet title={t("What is my skin type?")} width="sm:max-w-[560px]" onClose={onClose}>
      <div className="space-y-7">
        {skinQuestions.map(({ id, text, answers: choices }, index) => (
          <fieldset key={id}>
            <legend className="text-[15px] font-medium leading-6">{index + 1}. {t(text)}</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {choices.map(([value, label]) => (
                <label key={value} className="cursor-pointer">
                  <input type="radio" name={`skin-${id}`} checked={answers[id] === value} onChange={() => setAnswers((current) => ({ ...current, [id]: value }))} className="peer sr-only" />
                  <span className="inline-flex min-h-11 items-center rounded-control border border-slate-300 px-4 text-sm text-slate-800 transition-colors hover:border-slate-950 peer-checked:border-brand-ink peer-checked:bg-brand peer-checked:text-on-brand peer-focus-visible:ring-2 peer-focus-visible:ring-slate-950 peer-focus-visible:ring-offset-2">{t(label)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <div role="status" className="empty:hidden">
          {types ? (
            <div className="rounded-box bg-soft p-5">
              <p className="heading text-xl">{t("Your skin is probably {kind}.", { kind: kinds(types) })}</p>
              <p className="mt-2 text-[15px] leading-6 text-slate-700">
                {fits.length === types.length ? t("This product is made for it.") : fits.length ? t("This product is made for {kind} skin. Try it on a small spot first.", { kind: kinds(fits) }) : t("This product is made for {kind} skin.", { kind: kinds(goodFor) })} {t("This is a first idea, not advice from a doctor.")}
              </p>
              <Link to={`/products?attribute=${encodeURIComponent(`skin-type:${types[0]}`)}`} onClick={onClose} className="link-quiet mt-2 font-medium underline">{t("See everything for {kind} skin", { kind: kinds([types[0]!]) })}</Link>
            </div>
          ) : null}
        </div>
      </div>
    </Sheet>
  );
}
