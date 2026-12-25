import type { HeroVersion } from "../../../../../hero-kit/VersionHistory";
import type { TextOverImageConfig } from "@shoppilot/shared";
import { apiFetch } from "../../../../../../lib/api";

const base = (pageKey: string) => `/api/cms/pages/${pageKey}/sections/hero/text-over-image`;

/** What the API knows about a page's Text Over Image hero. */
export type TextOverImageState = {
  draft: TextOverImageConfig | null;
  published: TextOverImageConfig | null;
  revision: number;
  draftSavedAt: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  /** Which of the five hero layouts the public site is showing right now. */
  liveLayout: string;
  /** True when the live site is rendering the published Text Over Image config. */
  isLive: boolean;
};

export const fetchTextOverImage = async (pageKey = "home") => {
  const response = await apiFetch<TextOverImageState>(base(pageKey));
  if (!response.data) throw new Error("The hero couldn't be loaded.");
  return response.data;
};

export const saveTextOverImageDraft = async (config: TextOverImageConfig, expectedRevision: number, pageKey = "home") => {
  const response = await apiFetch<TextOverImageState>(`${base(pageKey)}/draft`, {
    method: "PUT",
    body: JSON.stringify({ config, expectedRevision })
  });
  if (!response.data) throw new Error("The draft couldn't be saved.");
  return response.data;
};

export const publishTextOverImage = async (config: TextOverImageConfig, expectedRevision: number, pageKey = "home") => {
  const response = await apiFetch<TextOverImageState>(`${base(pageKey)}/publish`, {
    method: "POST",
    body: JSON.stringify({ config, expectedRevision })
  });
  if (!response.data) throw new Error("The hero couldn't be published.");
  return response.data;
};

export const discardTextOverImageDraft = async (expectedRevision: number, pageKey = "home") => {
  const response = await apiFetch<TextOverImageState>(`${base(pageKey)}/discard-draft`, {
    method: "POST",
    body: JSON.stringify({ expectedRevision })
  });
  if (!response.data) throw new Error("The draft couldn't be discarded.");
  return response.data;
};

// Photo upload and the "photos already on your site" list are shared with every
// hero builder.
export * from "../../../../../hero-kit/upload";

export type { HeroVersion };

export const fetchTextOverImageHistory = async (pageKey = "home") => {
  const response = await apiFetch<HeroVersion<TextOverImageConfig>[]>(`${base(pageKey)}/history`);
  return response.data ?? [];
};

/** Loads a past version into the draft. The live hero is untouched until the merchant publishes. */
export const restoreTextOverImageVersion = async (versionId: string, expectedRevision: number, pageKey = "home") => {
  const response = await apiFetch<TextOverImageState>(`${base(pageKey)}/history/${versionId}/restore`, {
    method: "POST",
    body: JSON.stringify({ expectedRevision })
  });
  if (!response.data) throw new Error("That version couldn't be loaded.");
  return response.data;
};
