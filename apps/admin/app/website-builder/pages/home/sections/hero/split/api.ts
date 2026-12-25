import type { SplitConfig } from "@shoppilot/shared";
import { apiFetch } from "../../../../../../lib/api";
import type { HeroVersion } from "../../../../../hero-kit/VersionHistory";
import type { DraftState } from "../../../../../hero-kit/useDraftWorkflow";

const base = (pageKey: string) => `/api/cms/pages/${pageKey}/sections/hero/split`;

/** What the API knows about a page's Split hero. */
export type SplitState = DraftState<SplitConfig> & {
  publishedAt: string | null;
};

export const fetchSplit = async (pageKey = "home") => {
  const response = await apiFetch<SplitState>(base(pageKey));
  if (!response.data) throw new Error("The hero couldn't be loaded.");
  return response.data;
};

export const saveSplitDraft = async (config: SplitConfig, expectedRevision: number, pageKey = "home") => {
  const response = await apiFetch<SplitState>(`${base(pageKey)}/draft`, {
    method: "PUT",
    body: JSON.stringify({ config, expectedRevision })
  });
  if (!response.data) throw new Error("The draft couldn't be saved.");
  return response.data;
};

export const publishSplit = async (config: SplitConfig, expectedRevision: number, pageKey = "home") => {
  const response = await apiFetch<SplitState>(`${base(pageKey)}/publish`, {
    method: "POST",
    body: JSON.stringify({ config, expectedRevision })
  });
  if (!response.data) throw new Error("The hero couldn't be published.");
  return response.data;
};

export const discardSplitDraft = async (expectedRevision: number, pageKey = "home") => {
  const response = await apiFetch<SplitState>(`${base(pageKey)}/discard-draft`, {
    method: "POST",
    body: JSON.stringify({ expectedRevision })
  });
  if (!response.data) throw new Error("The draft couldn't be discarded.");
  return response.data;
};

/** True once the store has started using the new Split (a saved draft or a published copy exists). */
export const isUpgraded = (state: Pick<SplitState, "draft" | "published">) => Boolean(state.draft || state.published);

export const fetchSplitHistory = async (pageKey = "home") => {
  const response = await apiFetch<HeroVersion<SplitConfig>[]>(`${base(pageKey)}/history`);
  return response.data ?? [];
};

/** Loads a past version into the draft. The live hero is untouched until the merchant publishes. */
export const restoreSplitVersion = async (versionId: string, expectedRevision: number, pageKey = "home") => {
  const response = await apiFetch<SplitState>(`${base(pageKey)}/history/${versionId}/restore`, {
    method: "POST",
    body: JSON.stringify({ expectedRevision })
  });
  if (!response.data) throw new Error("That version couldn't be loaded.");
  return response.data;
};
