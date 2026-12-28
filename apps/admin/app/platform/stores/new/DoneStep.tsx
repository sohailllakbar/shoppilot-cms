import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminToast } from "../../../components/AdminToast";
import { SignInDetails } from "../../../components/SignInDetails";
import { RowButton } from "../../../components/simpleForm";
import { getApiErrorMessage } from "../../../lib/api";
import { addressOfStore } from "../../../lib/storefront";
import { StoreWindow } from "../../../website-builder/look/StoreWindow";
import { openAsOwner } from "../../openAsOwner";
import type { Opened, Wish } from "./wish";

const next: Array<[title: string, text: string]> = [
  ["Send the sign-in to the owner", "They choose their own password after the first sign-in."],
  ["Put real products in", "Open a sample, change its photo, name and price, and save. Or add a new one."],
  ["Take the samples away", "One button under Products. The owner's own products stay."],
  ["Open for orders", "Until then people can look around, but nobody can order a sample."]
];

/** The new shop, as it really is, with everything the owner needs. */
export function DoneStep({ opened: { store, owner }, wish, onAgain }: { opened: Opened; wish: Wish; onAgain: () => void }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [isOpening, setIsOpening] = useState(false);
  const isShown = store.status === "active";
  const address = addressOfStore(store.slug);

  const setUp = async () => {
    setIsOpening(true);
    try {
      if (await openAsOwner(store, { name: wish.ownerName.trim(), email: owner.email })) router.push("/dashboard");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The admin of this shop could not open. Please try again."));
    } finally {
      setIsOpening(false);
    }
  };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="min-w-0 space-y-6">
        <SignInDetails name={wish.ownerName.trim()} email={owner.email} password={owner.password} emailed={owner.emailed} about={`your shop "${store.name}" is ready. Here is your sign-in.`} />
        <section aria-label="What comes next" className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-5">
          <h2 className="text-xl font-semibold text-strong">What comes next</h2>
          <ol className="mt-4 space-y-4">
            {(isShown ? next : [["Switch the shop on", "Nobody can open it yet. You find the switch on its page under Client stores."] as [string, string], ...next]).map(([title, text], index) => (
              <li key={title} className="flex gap-3">
                <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-zinc-800 text-sm font-semibold text-strong">{index + 1}</span>
                <span className="min-w-0">
                  <span className="block font-semibold leading-7 text-strong">{title}</span>
                  <span className="block text-sm leading-6 text-zinc-400">{text}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-zinc-800 pt-5">
            {isShown ? <button type="button" disabled={isOpening} onClick={() => void setUp()} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60">{isOpening ? "Opening…" : "Set it up for the owner"}</button> : null}
            {isShown && address ? <a href={address} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">See the shop <ExternalLink aria-hidden="true" className="h-4 w-4" /></a> : null}
            <Link href={`/platform/stores/${store._id}`} className="inline-flex min-h-11 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">Plan and people</Link>
            <RowButton onClick={onAgain}>Open another shop</RowButton>
          </div>
        </section>
      </div>
      {isShown && address ? (
        <StoreWindow dress={{ storeLook: wish.look, primaryColor: wish.primaryColor, secondaryColor: wish.secondaryColor }} productSlug="" address={(path) => addressOfStore(store.slug, path) ?? path} title={store.name} hint="This is the real shop. You can scroll and tap in it." />
      ) : (
        <p className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 text-sm leading-6 text-zinc-400">
          {isShown ? "This website shows only one shop until every shop has its own address. The person who runs the server can set that: NEXT_PUBLIC_STOREFRONT_URL with {slug} in it." : "You can look at the shop here as soon as it is switched on."}
        </p>
      )}
    </div>
  );
}
