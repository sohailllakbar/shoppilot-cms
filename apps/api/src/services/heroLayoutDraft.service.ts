import type { z } from "zod";
import { HeroSectionModel, type HeroSection } from "../models/heroSection.model.js";
import { ApiError, type ValidationErrorDetail } from "../utils/api-error.js";
import { resolveScheduleBoundary } from "../utils/timezone.js";
import { getHeroSection } from "./heroSection.service.js";
import { getStoreTimeZone } from "./settings.service.js";

const sectionKey = "hero";

/**
 * Draft / publish for a builder-based hero layout (Text Over Image, Split, ...).
 *
 * Two copies of the layout's configuration live on the hero document:
 *   - `draft`     what the editor loads, edits and saves. Never public.
 *   - `published` what the public endpoint serves.
 * Nothing in here writes `published` except `publish`, and the public hero
 * endpoint reads nothing else — so editing, saving a draft or previewing can't
 * change the live site.
 *
 * Every layout gets the same guarantees because they all go through this one
 * engine: the optimistic-concurrency check, the draft that leaves `updatedAt`
 * alone, the schedule written in the store's own time zone, and the mirror into
 * the classic flat fields. A layout supplies only what is specific to it: which
 * field it lives in, the schema a config must pass to go live, and how its
 * config maps onto the classic fields.
 */

/** What the engine needs from a layout's configuration: the schedule it publishes. */
type LayoutConfig = { schedule: { alwaysShow: boolean; startDate: string | null; endDate: string | null } };

type StoredLayout<TConfig> = {
  draft?: TConfig | null;
  published?: TConfig | null;
  revision?: number;
  draftSavedAt?: Date | null;
  publishedAt?: Date | null;
  history?: Array<{ _id: { toString(): string }; config: TConfig; publishedAt: Date; publishedBy?: { toString(): string } | null }>;
};

/** How many published versions a layout remembers. */
export const HERO_HISTORY_LIMIT = 15;

export type LayoutEngineOptions<TConfig extends LayoutConfig> = {
  /** Where on the hero document the layout keeps its draft/published pair. */
  field: "textOverImage" | "split" | "banner" | "slider";
  /** The `heroStyle` the layout owns while it is the live one. */
  heroStyle: HeroSection["heroStyle"];
  /** What a configuration must satisfy to go live — stricter than a draft. */
  publishable: z.ZodType<TConfig, z.ZodTypeDef, unknown>;
  /** The classic flat fields to keep in step with a published config. */
  mirror: (config: TConfig) => Record<string, unknown>;
};

/** JSON with sorted keys, so two structurally equal configs compare equal. */
const stableStringify = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, entry]) => `${JSON.stringify(key)}:${stableStringify(entry)}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value);
};

const plain = <T>(value: T | null | undefined): T | null => {
  if (!value) return null;
  // Mixed fields come back as plain objects already; this guards against a
  // document that has been hydrated with Mongoose internals attached.
  return JSON.parse(JSON.stringify(value)) as T;
};

const conflict = () =>
  new ApiError(409, "This hero was changed in another tab or by a teammate since you opened it. Reload to see the latest version before saving again.");

/**
 * A date window written as the merchant sees it (two calendar days) becomes the
 * store's own midnight-to-midnight, whatever time zone the server runs in. A
 * window that isn't complete is treated as "always show" rather than half-applied.
 */
const scheduleFields = async (schedule: LayoutConfig["schedule"]) => {
  if (schedule.alwaysShow || !schedule.startDate || !schedule.endDate) {
    return { alwaysShow: true, startDate: null, endDate: null };
  }

  const timeZone = await getStoreTimeZone();
  return {
    alwaysShow: false,
    startDate: resolveScheduleBoundary(new Date(`${schedule.startDate}T00:00:00Z`), "start", timeZone),
    endDate: resolveScheduleBoundary(new Date(`${schedule.endDate}T00:00:00Z`), "end", timeZone)
  };
};

export const createLayoutEngine = <TConfig extends LayoutConfig>({ field, heroStyle, publishable, mirror }: LayoutEngineOptions<TConfig>) => {
  const path = (key: string) => `${field}.${key}`;

  const stored = (hero: HeroSection) => ((hero as unknown as Record<string, StoredLayout<TConfig> | undefined>)[field] ?? {}) as StoredLayout<TConfig>;

  const stateOf = (hero: HeroSection) => {
    const layout = stored(hero);
    const draft = plain(layout.draft);
    const published = plain(layout.published);

    return {
      draft,
      published,
      revision: layout.revision ?? 0,
      draftSavedAt: layout.draftSavedAt ?? null,
      publishedAt: layout.publishedAt ?? null,
      hasUnpublishedChanges: draft ? !published || stableStringify(draft) !== stableStringify(published) : false,
      // What the public site is showing right now for this page.
      liveLayout: hero.heroStyle,
      isLive: hero.heroStyle === heroStyle && Boolean(published) && hero.isEnabled
    };
  };

  /** Only matches the document if it is still at the revision the editor loaded. */
  const revisionFilter = (expectedRevision: number | undefined) => {
    if (expectedRevision === undefined) return {};
    return {
      $or: [
        { [path("revision")]: expectedRevision },
        // Documents saved before this layout existed have no revision field at all.
        ...(expectedRevision === 0 ? [{ [path("revision")]: { $exists: false } }] : [])
      ]
    };
  };

  const getState = async (pageKey: string) => stateOf(await getHeroSection(pageKey));

  const saveDraft = async (pageKey: string, config: TConfig, userId: string, expectedRevision?: number) => {
    const normalizedPageKey = pageKey.toLowerCase();
    await getHeroSection(normalizedPageKey);

    const updated = await HeroSectionModel.findOneAndUpdate(
      { pageKey: normalizedPageKey, sectionKey, ...revisionFilter(expectedRevision) },
      {
        $set: {
          [path("draft")]: config,
          [path("draftSavedAt")]: new Date(),
          [path("draftSavedBy")]: userId
        },
        $inc: { [path("revision")]: 1 }
      },
      // A draft is invisible to the public site and to the classic hero form,
      // so saving one must not bump `updatedAt` and make an open classic form
      // think someone else changed the hero.
      { returnDocument: "after", timestamps: false }
    );

    if (!updated) throw conflict();
    return stateOf(updated);
  };

  const discardDraft = async (pageKey: string, userId: string, expectedRevision?: number) => {
    const normalizedPageKey = pageKey.toLowerCase();
    const hero = await getHeroSection(normalizedPageKey);
    const published = plain(stored(hero).published);

    const updated = await HeroSectionModel.findOneAndUpdate(
      { pageKey: normalizedPageKey, sectionKey, ...revisionFilter(expectedRevision) },
      {
        $set: {
          // Back to exactly what is live, or to nothing if nothing was ever published.
          [path("draft")]: published,
          [path("draftSavedAt")]: new Date(),
          [path("draftSavedBy")]: userId
        },
        $inc: { [path("revision")]: 1 }
      },
      { returnDocument: "after", timestamps: false }
    );

    if (!updated) throw conflict();
    return stateOf(updated);
  };

  /**
   * Makes `input` (or, when none is sent, the stored draft) the live version.
   *
   * The compatible parts are copied into the classic flat fields. The other
   * layouts still read those fields, so mirroring headline, copy, photos and
   * button text is what lets a merchant switch layouts later and find their
   * content waiting rather than blank. It also keeps the public endpoint's
   * existing gates (`isEnabled`, schedule, device list) authoritative without a
   * second code path.
   */
  const publish = async (pageKey: string, input: TConfig | undefined, userId: string, expectedRevision?: number) => {
    const normalizedPageKey = pageKey.toLowerCase();
    const hero = await getHeroSection(normalizedPageKey);

    let config = input;
    if (!config) {
      const draft = plain(stored(hero).draft);
      if (!draft) throw new ApiError(400, "There is no draft to publish yet. Make a change and save a draft first.");

      // A stored draft was only validated as a draft; check it can go live.
      const result = publishable.safeParse(draft);
      if (!result.success) {
        const details: ValidationErrorDetail[] = result.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
        throw new ApiError(400, "Validation failed", details);
      }
      config = result.data;
    }

    const schedule = await scheduleFields(config.schedule);
    const now = new Date();

    // Remember what goes live. The first time a layout is published after history
    // existed, also keep the version it replaces so there is something to go back to.
    const layout = stored(hero);
    const previous = plain(layout.published);
    const remembered: Array<{ config: TConfig; publishedAt: Date; publishedBy: string | null }> = [];
    if (previous && !(layout.history?.length)) {
      remembered.push({ config: previous, publishedAt: layout.publishedAt ?? now, publishedBy: null });
    }
    remembered.push({ config, publishedAt: now, publishedBy: userId });

    const updated = await HeroSectionModel.findOneAndUpdate(
      { pageKey: normalizedPageKey, sectionKey, ...revisionFilter(expectedRevision) },
      {
        $set: {
          ...mirror(config),
          ...schedule,
          [path("draft")]: config,
          [path("published")]: config,
          [path("draftSavedAt")]: now,
          [path("draftSavedBy")]: userId,
          [path("publishedAt")]: now,
          [path("publishedBy")]: userId,
          updatedBy: userId
        },
        $inc: { [path("revision")]: 1 },
        $push: { [path("history")]: { $each: remembered, $slice: -HERO_HISTORY_LIMIT } }
      },
      { returnDocument: "after", runValidators: true }
    );

    if (!updated) throw conflict();
    return stateOf(updated);
  };

  /** Past published versions, newest first. `isCurrent` marks the one that is live now. */
  const listVersions = async (pageKey: string) => {
    const hero = await getHeroSection(pageKey);
    const layout = stored(hero);
    const live = layout.published ? stableStringify(plain(layout.published)) : null;
    return [...(layout.history ?? [])]
      .reverse()
      .map((entry) => {
        const config = plain(entry.config);
        return {
          id: entry._id.toString(),
          publishedAt: entry.publishedAt,
          publishedBy: entry.publishedBy ? entry.publishedBy.toString() : null,
          isCurrent: live !== null && stableStringify(config) === live,
          config
        };
      });
  };

  /**
   * Loads a past version into the draft. It never touches what is live: the
   * merchant reviews it in the editor and publishes it like any other change.
   */
  const restoreVersion = async (pageKey: string, versionId: string, userId: string, expectedRevision?: number) => {
    const normalizedPageKey = pageKey.toLowerCase();
    const hero = await getHeroSection(normalizedPageKey);
    const entry = stored(hero).history?.find((item) => item._id.toString() === versionId);
    if (!entry) throw new ApiError(404, "That version is no longer available.");

    const updated = await HeroSectionModel.findOneAndUpdate(
      { pageKey: normalizedPageKey, sectionKey, ...revisionFilter(expectedRevision) },
      {
        $set: {
          [path("draft")]: plain(entry.config),
          [path("draftSavedAt")]: new Date(),
          [path("draftSavedBy")]: userId
        },
        $inc: { [path("revision")]: 1 }
      },
      { returnDocument: "after", timestamps: false }
    );

    if (!updated) throw conflict();
    return stateOf(updated);
  };

  /** The fields of a hero that shows this config, for a look at it before anything is saved. */
  const asLive = (config: TConfig) => ({ ...mirror(config), [field]: { published: config } });

  return { asLive, stateOf, getState, saveDraft, discardDraft, publish, listVersions, restoreVersion };
};
