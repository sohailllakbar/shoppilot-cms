import { formatDate, ltr, t } from "@shoppilot/shared";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { LineIcon } from "../../components/LineIcon";
import { PageBanner } from "../../components/PageBanner";
import { Notice, TextField } from "../../components/TextField";
import { cardFromLink, keepCard, keptCard } from "../../lib/giftCard";
import { formatMoney, requestStorefrontApi, useStoreCurrency, useStoreStatus } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

type GiftCard = {
  code: string;
  state: "open" | "empty" | "expired" | "stopped";
  /** "return" is money that somebody gets back, and no present. */
  kind: "sold" | "present" | "return";
  amount: number;
  left: number;
  name: string;
  message: string;
  validUntil: string | null;
};

const whyNot = {
  empty: "Everything on this card is spent.",
  expired: "This card has ended. Please contact us.",
  stopped: "This card cannot be used any more. Please contact us."
} as const;

export default function GiftCardPage() {
  useDocumentMeta({ title: t("Your gift card"), noindex: true });
  useStoreCurrency(); // re-render once the store currency has loaded
  const [code, setCode] = useState("");
  const [card, setCard] = useState<GiftCard | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const look = async (typed: string) => {
    setIsLoading(true);
    setError("");
    try {
      const { data } = await requestStorefrontApi<{ card: GiftCard }>("/api/gift-cards/look", { method: "POST", body: JSON.stringify({ code: typed }) });
      setCard(data?.card ?? null);
      if (data) keepCard(data.card.state === "open" ? data.card.code : "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const known = cardFromLink() || keptCard();
    if (!known) return;
    setCode(known);
    void look(known);
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void look(code);
  };
  const another = () => {
    setCard(null);
    setCode("");
  };

  return (
    <>
      <PageBanner title={card?.kind === "return" ? t("Your credit") : t("Your gift card")} description={card ? undefined : t("See how much is left on it.")} />
      {card ? <OpenCard card={card} onAnother={another} /> : (
        <form onSubmit={submit} className="mx-auto max-w-[420px] space-y-3 px-5 pb-16 pt-2 sm:pb-24">
          <TextField label={t("Code of the card")} autoComplete="off" value={code} onChange={setCode} hint={t("It starts with GC.")} missing={t("Please enter the code.")} required />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <button disabled={isLoading} className="btn btn-primary w-full">{isLoading ? t("Looking…") : t("Show what is left")}</button>
        </form>
      )}
    </>
  );
}

function OpenCard({ card, onAnother }: { card: GiftCard; onAnother: () => void }) {
  const { storeName } = useStoreStatus().settings;
  const isOpen = card.state === "open";
  return (
    <section className="mx-auto max-w-[460px] px-5 pb-16 pt-2 sm:pb-24">
      {card.message ? <p className="mb-6 whitespace-pre-line break-words text-center text-lg leading-8 text-slate-950">“{card.message}”</p> : null}
      <div className={`flex aspect-[1.6] flex-col justify-between rounded-box bg-brand p-6 text-on-brand shadow-lg sm:p-8 ${isOpen ? "" : "opacity-60"}`}>
        <div className="flex items-start justify-between gap-4">
          <p className="heading min-w-0 break-words text-lg leading-tight sm:text-xl">{storeName}</p>
          <LineIcon name="gift" className="h-7 w-7 shrink-0" />
        </div>
        <div>
          <p className="heading text-[2.25rem] leading-none sm:text-[2.75rem]">{formatMoney(card.left)}</p>
          {card.left < card.amount ? <p className="mt-2 text-sm">{t("left of {amount}", { amount: formatMoney(card.amount) })}</p> : null}
        </div>
        <p dir="ltr" className="whitespace-nowrap text-[15px] tracking-[0.08em] sm:text-lg sm:tracking-[0.12em]">{ltr(card.code)}</p>
      </div>
      <div className="mt-7 text-center text-[15px] leading-7 text-slate-600">
        {isOpen ? (
          <>
            <p>{t("We keep it ready for you: it is already in your checkout. What you do not spend stays on it.")}</p>
            {card.validUntil ? <p>{t("You can use it until {date}.", { date: formatDate(card.validUntil, { day: "numeric", month: "long", year: "numeric" }) })}</p> : null}
          </>
        ) : <p role="status">{t(whyNot[card.state as keyof typeof whyNot])}</p>}
      </div>
      <Link to={isOpen || card.state === "empty" ? "/products" : "/contact"} className="btn btn-primary mt-6 w-full">{isOpen || card.state === "empty" ? t("Start shopping") : t("Contact us")}</Link>
      <div className="mt-3 text-center"><button type="button" onClick={onAnother} className="link-quiet underline">{t("Look at another card")}</button></div>
    </section>
  );
}
