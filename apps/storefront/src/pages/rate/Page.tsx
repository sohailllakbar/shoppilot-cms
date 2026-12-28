import { t } from "@shoppilot/shared";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { EmptyNote } from "../../components/EmptyNote";
import { PageBanner } from "../../components/PageBanner";
import { Stars, StarChoice } from "../../components/StarRating";
import { StorePhoto } from "../../components/StorePhoto";
import { Notice, TextField } from "../../components/TextField";
import { requestStorefrontApi } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

type Bought = { product: string; name: string; slug: string; image: string; rating: number };
type Rating = { firstName: string; items: Bought[]; noMessages: boolean };

/** Opened from a message some days after the parcel: how are the things of this one order? */
export default function RatePage() {
  useDocumentMeta({ title: t("How is it?"), noindex: true });
  const { code = "" } = useParams();
  const address = `/api/reviews/of-order/${encodeURIComponent(code)}`;
  const [order, setOrder] = useState<Rating | null>(null);
  const [problem, setProblem] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let isGone = false;
    requestStorefrontApi<Rating>(address)
      .then(({ data }) => {
        if (!isGone && data) setOrder(data);
      })
      .catch((cause: unknown) => {
        if (!isGone) setProblem(cause instanceof Error ? cause.message : t("We could not open this link. Please try again."));
      });
    return () => {
      isGone = true;
    };
  }, [address]);

  const noMessages = async () => {
    setIsBusy(true);
    setProblem("");
    try {
      await requestStorefrontApi(`${address}/no-messages`, { method: "POST" });
      setOrder((current) => current && { ...current, noMessages: true });
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : t("This did not work. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  if (!order) {
    return problem ? <EmptyNote level={1} icon="chat" title={t("We could not open this link")} text={problem}><Link to="/products" className="btn btn-primary">{t("Go to the store")}</Link></EmptyNote> : <p role="status" className="px-5 py-24 text-center text-slate-600">{t("One moment…")}</p>;
  }
  const isDone = order.items.length > 0 && order.items.every(({ rating }) => rating);

  return (
    <>
      <PageBanner current={t("How is it?")} title={isDone ? order.firstName ? t("Thank you, {name}", { name: order.firstName }) : t("Thank you") : order.firstName ? t("How is it, {name}?", { name: order.firstName }) : t("How is it?")} description={isDone ? t("It helps other people to choose, and it helps us to get better.") : t("Tap the stars. A few words are nice, but you do not have to.")} />
      <section className="mx-auto max-w-xl px-4 pb-14 pt-4 sm:px-6 sm:pb-20">
        {order.items.length ? (
          <ul className="space-y-4">
            {order.items.map((item) => (
              <li key={item.product} className="rounded-box border border-slate-200 p-4 sm:p-6">
                <RateOne item={item} address={address} firstName={order.firstName} onDone={(rating) => setOrder((current) => current && { ...current, items: current.items.map((each) => (each.product === item.product ? { ...each, rating } : each)) })} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-center text-slate-600">{t("The things of this order are not in our store any more. Thank you for looking!")}</p>
        )}
        {problem ? <div className="mt-4"><Notice tone="bad">{problem}</Notice></div> : null}
        <div className="mt-6 flex flex-col items-center gap-1 text-center">
          <Link to="/products" className="link-quiet underline">{t("Go to the store")}</Link>
          {order.noMessages ? (
            <p role="status" className="py-2 text-sm leading-6 text-slate-600">{t("We will not write to you like this again. You still hear from us about your own orders.")}</p>
          ) : (
            <button type="button" disabled={isBusy} onClick={() => void noMessages()} className="link-quiet underline">{t("Please do not send me messages like this")}</button>
          )}
        </div>
      </section>
    </>
  );
}

function RateOne({ item, address, firstName, onDone }: { item: Bought; address: string; firstName: string; onDone: (rating: number) => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setIsSending(true);
    setError("");
    try {
      await requestStorefrontApi(address, { method: "POST", body: JSON.stringify({ product: item.product, rating, comment }) });
      onDone(rating);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("We could not send it. Please try again."));
      setIsSending(false);
    }
  };

  return (
    <div className="flex gap-4">
      <StorePhoto src={item.image} alt="" className="h-24 w-20 shrink-0 bg-slate-100 object-cover" />
      <div className="min-w-0 flex-1">
        <h2 className="break-words text-[15px] font-medium leading-6 text-slate-950">{item.name}</h2>
        {item.rating ? (
          <div role="status" className="mt-2 space-y-1">
            <Stars rating={item.rating} />
            <p className="text-sm leading-6 text-slate-600">{t("Thank you. It shows in the store after we have looked at it.")}</p>
          </div>
        ) : (
          <form onSubmit={(event) => void send(event)} aria-label={t("Your stars for {name}", { name: item.name })} className="mt-1 space-y-3">
            <div className="-ms-1.5"><StarChoice isLabelHidden label={t("Your stars for {name}", { name: item.name })} name={`stars-${item.product}`} value={rating} onChange={setRating} /></div>
            {rating ? (
              <>
                <TextField label={t("A few words (optional)")} rows={3} value={comment} onChange={setComment} hint={firstName ? t("Others see only your first name, {name}.", { name: firstName }) : undefined} />
                {error ? <Notice tone="bad">{error}</Notice> : null}
                <button disabled={isSending} className="btn btn-primary w-full">{isSending ? t("Sending…") : t("Send")}</button>
              </>
            ) : null}
          </form>
        )}
      </div>
    </div>
  );
}
