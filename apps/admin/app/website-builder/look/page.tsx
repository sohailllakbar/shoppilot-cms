"use client";

import { brandPalette, isTooLightForButtons, storeLook, storeLooks, storeType, type StoreDress } from "@shoppilot/shared";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { AuthGuard } from "../../components/AuthGuard";
import { ColorInput, RowButton } from "../../components/simpleForm";
import { Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { refreshData, useData } from "../../lib/useData";
import { SaveBar, useSectionForm } from "../SaveBar";
import { LookCard } from "./LookCard";
import { StoreWindow } from "./StoreWindow";

type Dress = Required<StoreDress>;
type Settings = Partial<Dress> & { storeName?: string; storeType?: string };
type Products = { items?: Array<{ name: string; slug: string; images?: string[] }> };

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const isPair = (dress: StoreDress, pair: { primary: string; secondary: string }) => same(dress.primaryColor ?? "", pair.primary) && same(dress.secondaryColor ?? "", pair.secondary);
/** Colours of one of our looks change with the look. An owner's own colours stay. */
const isOurs = (dress: StoreDress) => storeLooks.some((look) => look.pairs.some((pair) => isPair(dress, pair)));
const inLook = (id: string, dress: Dress): Dress => {
  const [pair] = storeLook(id).pairs;
  return pair && isOurs(dress) ? { storeLook: id, primaryColor: pair.primary, secondaryColor: pair.secondary } : { ...dress, storeLook: id };
};

export default function LookPage() {
  const toast = useAdminToast();
  const products = useData<Products>("/api/products?page=1&limit=4").data?.items ?? [];
  const [storeName, setStoreName] = useState("Your store");
  const [kind, setKind] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Dress | null>(null);
  /** What the store wore before the last save, for the way back. */
  const [before, setBefore] = useState<Dress | null>(null);
  const { form, setForm, isDirty, isLoaded, open, discard } = useSectionForm<Dress>({ storeLook: storeLooks[0]!.id, primaryColor: "#111827", secondaryColor: "#f59e0b" });
  const look = storeLook(form.storeLook);

  const load = async () => {
    setError("");
    try {
      const settings = (await apiFetch<{ settings?: Settings }>("/api/settings")).data?.settings ?? {};
      const dress = { storeLook: storeLook(settings.storeLook).id, primaryColor: settings.primaryColor ?? "#111827", secondaryColor: settings.secondaryColor ?? "#f59e0b" };
      setStoreName(settings.storeName || "Your store");
      setKind(settings.storeType ?? "");
      setSaved(dress);
      open(dress);
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not load. Please try again."));
    }
  };

  useEffect(() => {
    void load();
    // Once, when the page opens.
  }, []);

  const save = async (dress: Dress) => {
    setIsSaving(true);
    setError("");
    try {
      await apiFetch("/api/settings", { method: "PATCH", body: JSON.stringify(dress) });
      void refreshData("/api/settings");
      setBefore(saved);
      setSaved(dress);
      open(dress);
      toast.success(`Saved. Your store wears ${storeLook(dress.storeLook).name} now.`);
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const change = (next: Dress) => {
    setError("");
    setForm(next);
  };
  const photos = products.flatMap(({ name, images }) => (images?.[0] ? [{ name, image: images[0] }] : []));
  const isTooLight = isTooLightForButtons(form.primaryColor, look.colours.page);
  const palette = brandPalette(form.primaryColor, form.secondaryColor, look.colours.page);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header>
            <Link href="/website-builder" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-zinc-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> Home page</Link>
            <h1 className="font-admin-heading mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Look and colours</h1>
            <p className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">One tap changes the letters, colours, corners and photos of every page. Your products and words stay as they are.{kind && kind !== "other" ? ` For ${storeType(kind).name.toLowerCase()} we like ${storeLook(storeType(kind).look).name}.` : ""}</p>
          </header>

          {isLoaded ? (
            <>
              {before && !isDirty ? (
                <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:px-5">
                  <p className="text-sm leading-6 text-zinc-300">Not what you wanted?</p>
                  <RowButton disabled={isSaving} onClick={() => void save(before)}>Go back to {before.storeLook === saved?.storeLook ? "the colours before" : storeLook(before.storeLook).name}</RowButton>
                </div>
              ) : null}
              <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <div role="radiogroup" aria-label="Look" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
                    {storeLooks.map((option) => (
                      <LookCard
                        key={option.id}
                        look={option}
                        dress={option.id === form.storeLook ? form : inLook(option.id, form)}
                        storeName={storeName}
                        photos={photos}
                        isChosen={option.id === form.storeLook}
                        isWorn={option.id === saved?.storeLook}
                        onChoose={() => option.id !== form.storeLook && change(option.id === saved?.storeLook ? saved : inLook(option.id, form))}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 xl:row-span-2 xl:h-full">
                  <StoreWindow dress={form} productSlug={products[0]?.slug ?? ""} />
                </div>

                <Panel title="Colours" hint="The first is for buttons, the second for labels such as “New” and “Sale”.">
                  <div className="space-y-6 p-4 sm:p-5">
                    <div role="radiogroup" aria-label={`Colours that suit ${look.name}`} className="grid gap-3 sm:grid-cols-3">
                      {look.pairs.map((pair) => {
                        const isChosen = isPair(form, pair);
                        return (
                          <button key={pair.name} type="button" role="radio" aria-checked={isChosen} onClick={() => change({ ...form, primaryColor: pair.primary, secondaryColor: pair.secondary })} className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3 text-left text-sm font-semibold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${isChosen ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 hover:border-zinc-600"}`}>
                            <span aria-hidden="true" className="flex shrink-0 -space-x-2">
                              <span className="h-8 w-8 rounded-full border-2 border-zinc-600" style={{ background: pair.primary }} />
                              <span className="h-8 w-8 rounded-full border-2 border-zinc-600" style={{ background: pair.secondary }} />
                            </span>
                            {pair.name}
                          </button>
                        );
                      })}
                    </div>
                    <div>
                      <p className="mb-3 text-sm font-semibold text-zinc-300">Or your own</p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <ColorInput label="Buttons" value={form.primaryColor} onChange={(primaryColor) => change({ ...form, primaryColor })} />
                        <ColorInput label="Labels" value={form.secondaryColor} onChange={(secondaryColor) => change({ ...form, secondaryColor })} />
                      </div>
                    </div>
                    <p role="status" className="text-sm leading-6 text-zinc-400">
                      {isTooLight ? <span className="text-amber-200">This button colour is too light to see on your page, so your store uses black buttons instead.</span> : `The words on your buttons are ${palette.onBrand === "#ffffff" ? "white" : "dark"} by themselves, so they are always easy to read.`}
                    </p>
                  </div>
                </Panel>
              </div>
            </>
          ) : null}

          <SaveBar step={0} steps={1} onStep={() => undefined} onSave={() => void save(form)} isLoaded={isLoaded} isDirty={isDirty} isNew={false} isSaving={isSaving} error={error} onDiscard={() => void discard()} onRetry={() => void load()} />
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
