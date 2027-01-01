"use client";

import { storeType, say } from "@shoppilot/shared";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { SaveBar } from "../../components/formParts";
import { PageHead, Problem } from "../../components/listParts";
import { RowButton } from "../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { writeDate } from "../../lib/local";
import { storefrontUrl } from "../../lib/storefront";
import { refreshData, useData } from "../../lib/useData";
import { TradeStep } from "../../platform/stores/new/TradeStep";
import type { Kit } from "../../platform/stores/new/wish";
import { StoreWindow } from "../look/StoreWindow";
import { ReadOnce, type Claim } from "./ReadOnce";

type Mode = "design" | "samples";
type Designs = { kits: Kit[]; storeType: string; ownProducts: number; before: { type: string; mode: Mode; changedAt: string; resting: number } | null };

const productsIn = (count: number) => (count === 1 ? "product" : `${count} products`);
const nameOf = (type: string) => storeType(type).name.toLowerCase();

/** A whole new design around the shop's own products, looked at before it is put on, with a way back. */
export default function DesignsPage() {
  const toast = useAdminToast();
  const { data, error: loadError, mutate } = useData<Designs>("/api/designs");
  const [type, setType] = useState("");
  const [mode, setMode] = useState<Mode | null>(null);
  const [token, setToken] = useState("");
  const [lookError, setLookError] = useState("");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [claims, setClaims] = useState<Claim[] | null>(null);
  const storeWindow = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);

  const kit = data?.kits.find((option) => option.type === type);
  const wanted = mode ?? (data?.ownProducts === 0 ? "samples" : "design");
  const before = data?.before;

  useEffect(() => {
    if (!type) return;
    let isCurrent = true;
    setLookError("");
    apiFetch<{ token: string }>("/api/designs/try", { method: "POST", body: JSON.stringify({ type, mode: wanted }) }).then(
      (answer) => isCurrent && setToken(answer.data?.token ?? ""),
      (cause: unknown) => isCurrent && setLookError(getApiErrorMessage(cause, "The store in this design cannot be shown right now. Please try again."))
    );
    return () => {
      isCurrent = false;
    };
  }, [type, wanted]);

  const choose = (next: Kit) => {
    setType(next.type);
    setError("");
  };

  // On a phone the store stands below the pictures.
  useEffect(() => {
    const isBelow = type && (storeWindow.current?.getBoundingClientRect().top ?? 0) > window.innerHeight * 0.6;
    if (isBelow) storeWindow.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [type]);

  const change = async (work: () => Promise<Claim[] | null>, done: string, problem: string) => {
    setIsBusy(true);
    setError("");
    try {
      setClaims(await work());
      setType("");
      await Promise.all([mutate(), refreshData("/api/")]);
      toast.success(done);
      top.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    } catch (cause) {
      setError(getApiErrorMessage(cause, problem));
    } finally {
      setIsBusy(false);
    }
  };

  const putOn = async (design: string, how: Mode) => {
    const isAgain = Boolean(before?.resting) && how === "design" && design === before?.type;
    const text =
      how === "samples"
        ? say("Your home page, look, colours, menu and all products give way to our samples. Your own products rest, hidden from customers, and nobody can order while samples are shown. You can go back with one button.")
        : say`Your home page with its large picture, the look, colours and menu are replaced${isAgain ? ", and the samples leave" : ""}. Your products, orders and customers stay as they are. You can go back with one button.`;
    if (!(await ask({ title: `Put on the design for ${nameOf(design)}?`, text, yes: "Put it on" }))) return;
    await change(
      async () => (await apiFetch<{ claims: Claim[] }>("/api/designs", { method: "POST", body: JSON.stringify({ type: design, mode: how }) })).data?.claims ?? [],
      "Done. Your store wears the new design.",
      "The design could not be put on, so your store looks as it did. Please try again."
    );
  };

  const goBack = async () => {
    if (!(await ask({ title: "Go back to the design before?", text: say("Your store looks exactly as it did before. What you have changed on the home page, in the menu and in the colours since then is lost."), yes: "Go back" }))) return;
    await change(
      async () => {
        await apiFetch("/api/designs/back", { method: "POST" });
        return null;
      },
      "Your store looks as it did before.",
      "This did not work. Please press the button once more."
    );
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (type) void putOn(type, wanted);
          }}
          className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 pb-28 sm:px-6 sm:py-8 sm:pb-28"
        >
          <div ref={top} tabIndex={-1} className="outline-none">
            <PageHead title="Ready-made designs" back={["Home page", "/website-builder"]}>
              {say("A whole new home page, look, colours and menu in one step, made for what you sell. Your products, orders and customers stay as they are.")}
            </PageHead>
          </div>
          {loadError && !data ? <Problem>{getApiErrorMessage(loadError, "The designs could not load. Please open this page again.")}</Problem> : null}

          {claims ? <ReadOnce claims={claims} /> : null}

          {before ? (
            <div role="status" className="flex flex-col gap-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <p className="font-semibold leading-6 text-strong">Your store wears the design for {nameOf(before.type)}{before.resting ? ", with our samples" : ""}</p>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-400">
                  Since {writeDate(before.changedAt, { day: "numeric", month: "long" })}.{" "}
                  {before.resting ? `Your own ${productsIn(before.resting)} rest meanwhile. Nothing of them is lost.` : "Not what you wanted? Everything comes back exactly as it was."}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                {before.resting ? <RowButton disabled={isBusy} onClick={() => void putOn(before.type, "design")}>Keep it, with my own products</RowButton> : null}
                <RowButton disabled={isBusy} onClick={() => void goBack()}>Go back to how it was</RowButton>
              </div>
            </div>
          ) : null}

          {data ? (
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              <div className="min-w-0 space-y-6">
                <TradeStep kits={data.kits} chosen={type} onChoose={choose} />
              </div>
              <div ref={storeWindow} className="min-w-0 scroll-mt-20 space-y-4 xl:sticky xl:top-6">
                {kit ? (
                  <>
                    <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-3 sm:p-4">
                      <div role="radiogroup" aria-label="What comes with the design?" className="flex gap-2">
                        {([["design", data.ownProducts ? `Your own ${productsIn(data.ownProducts)}` : "Without products"], ["samples", `With ${kit.productCount} samples`]] as const).map(([value, label]) => (
                          <button key={value} type="button" role="radio" aria-checked={wanted === value} onClick={() => setMode(value)} className={`min-h-12 flex-1 rounded-xl border px-3 text-sm font-semibold leading-5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${wanted === value ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-strong"}`}>{label}</button>
                        ))}
                      </div>
                      <p role="status" className="mt-3 px-1 text-sm leading-6 text-zinc-400">
                        {wanted === "design" ? "The design is built around what you sell, and customers can go on ordering." : `A full shop to look around in.${data.ownProducts ? " Your own products rest meanwhile, and nobody can order." : " Nobody can order until you take the samples away."}`}
                      </p>
                    </div>
                    {lookError ? (
                      <Problem>{lookError}</Problem>
                    ) : (
                      <StoreWindow
                        title={`Your store for ${nameOf(type)}`}
                        hint="This is your real home page in the new design. Your customers see it only after you put it on."
                        dress={{ storeLook: kit.look, primaryColor: kit.primaryColor, secondaryColor: kit.secondaryColor }}
                        productSlug=""
                        pages={[[`/?design=${token}`, "Home"]]}
                        address={() => (token ? storefrontUrl(`/?design=${token}`) : "about:blank")}
                      />
                    )}
                  </>
                ) : (
                  <p className="hidden rounded-3xl border border-dashed border-zinc-700 px-6 py-16 text-center text-sm leading-6 text-zinc-400 xl:block">Choose a picture, and your own store appears here in the new design.</p>
                )}
              </div>
            </div>
          ) : null}

          {kit ? (
            <SaveBar label="Put on this design" isSaving={isBusy} error={error}>
              <RowButton disabled={isBusy} onClick={() => setType("")}>Not now</RowButton>
            </SaveBar>
          ) : error ? <Problem>{error}</Problem> : null}
          {before || claims ? null : <p className="text-sm leading-6 text-zinc-500">{say("Only want other letters or colours? They are under")} <Link href="/website-builder/look" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">{say("Look and colours")}</Link>.</p>}
        </form>
      </AdminLayout>
    </AuthGuard>
  );
}
