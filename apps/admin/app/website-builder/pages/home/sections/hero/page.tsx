"use client";

import { ImageIcon, Images, PanelLeft, Type } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PageHead } from "../../../../../components/listParts";
import { storefrontUrl } from "../../../../../lib/storefront";
import { AdminLayout } from "../../../../../components/AdminLayout";
import { ask } from "../../../../../components/AskWindow";
import { AuthGuard } from "../../../../../components/AuthGuard";
import { apiFetch, getApiErrorMessage } from "../../../../../lib/api";
import { toStoreDay } from "../../../../../lib/storeDay";
import { leaveQuestion } from "../../../../../lib/useLeaveWarning";
import { BuilderLoadError, BuilderLoading } from "../../../../hero-kit/BuilderChrome";
import { BannerBuilder } from "./banner/BannerBuilder";
import { SliderBuilder } from "./slider/SliderBuilder";
import { SplitBuilder } from "./split/SplitBuilder";
import { LayoutSwitcherBar } from "./text-over-image/LayoutSwitcherBar";
import { TextOverImageBuilder } from "./text-over-image/TextOverImageBuilder";
import type { HeroSectionResponse, HeroStyle, StoredHero } from "./types";

type Layout = Exclude<HeroStyle, "video">;

const layouts: Array<{ value: Layout; title: string; text: string; icon: typeof ImageIcon }> = [
  { value: "background_image", title: "Text over image", text: "Your words on a photo or a video", icon: Type },
  { value: "split_layout", title: "Split", text: "Words on one side, a photo on the other", icon: PanelLeft },
  { value: "designed_banner", title: "Full banner", text: "One finished picture you designed", icon: ImageIcon },
  { value: "slider", title: "Slider", text: "Several banners, one after the other", icon: Images }
];

const layoutOf = (hero: StoredHero): Layout => (hero.heroStyle === "video" ? "background_image" : (hero.heroStyle ?? "background_image"));

const readHero = async (): Promise<StoredHero> => {
  const [hero, settings] = await Promise.all([
    apiFetch<HeroSectionResponse>("/api/cms/pages/home/sections/hero"),
    apiFetch<{ settings: { timezone?: string } }>("/api/settings").catch(() => null)
  ]);
  const stored = hero.data?.hero ?? {};
  const timeZone = settings?.data?.settings.timezone;
  return { ...stored, startDate: toStoreDay(stored.startDate, timeZone) || null, endDate: toStoreDay(stored.endDate, timeZone) || null };
};

/** Choose a layout, then build it. Each layout has its own builder with a draft, a preview and a Publish button. */
export default function HeroPage() {
  const [hero, setHero] = useState<StoredHero | null>(null);
  const [layout, setLayout] = useState<Layout>("background_image");
  const [error, setError] = useState("");
  const [hasUnsaved, setHasUnsaved] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const stored = await readHero();
      setHero(stored);
      setLayout(layoutOf(stored));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, "Your hero could not load."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const choose = async (next: Layout) => {
    if (next === layout) return;
    if (hasUnsaved && !(await ask({ ...leaveQuestion, title: "Switch without saving?", yes: "Switch" }))) return;
    setHasUnsaved(false);
    setLayout(next);
  };

  // Which layout the store shows may have changed. The open builder keeps its own state.
  const refresh = () => void readHero().then(setHero, () => undefined);

  const props = hero ? { legacyHero: hero, onDirtyChange: setHasUnsaved, onPublished: refresh } : null;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-4 pb-24 lg:px-5 lg:pt-5">
          <PageHead title="Hero" back={["Home page", "/website-builder"]} store={["See your store", storefrontUrl()]}>The big picture at the top of your home page.</PageHead>
          {error ? <BuilderLoadError message={error} onRetry={() => void load()} /> : null}
          {!props && !error ? <BuilderLoading /> : null}
          {hero && props ? (
            <>
              <LayoutSwitcherBar options={layouts} value={layout} live={hero.isEnabled === false ? undefined : layoutOf(hero)} onChange={(next) => void choose(next)} />
              <div className="hero-builder">
                {layout === "background_image" ? <TextOverImageBuilder {...props} /> : null}
                {layout === "split_layout" ? <SplitBuilder {...props} /> : null}
                {layout === "designed_banner" ? <BannerBuilder {...props} /> : null}
                {layout === "slider" ? <SliderBuilder {...props} /> : null}
              </div>
            </>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
