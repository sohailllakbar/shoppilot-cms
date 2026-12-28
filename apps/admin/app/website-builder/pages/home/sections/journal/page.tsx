"use client";

import { articleCard, mostArticles, readJournal, type JournalSettings } from "@shoppilot/shared";
import { ArticleCards } from "@shoppilot/shared/react";
import Link from "next/link";
import { Select } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import type { ArticleListResponse } from "../../../../../journal/types";
import { useData } from "../../../../../lib/useData";
import { useStoreSettings } from "../../../../../lib/useMoney";
import { PreviewHint, ShopBlockPage } from "../ShopBlockPage";

const standardTitle = "From the journal";

export default function JournalPartPage() {
  const { data } = useData<ArticleListResponse>("/api/articles?page=1&limit=50&live=true");
  const timeZone = useStoreSettings()?.timezone;
  const articles = data?.articles ?? [];

  return (
    <ShopBlockPage<JournalSettings>
      type="journal"
      standardTitle={standardTitle}
      words="all"
      place={88}
      empty={readJournal({})}
      read={(section) => readJournal(section.settings)}
      write={({ most, topic }) => ({ settings: { most, topic } })}
      problemOf={() => ""}
      preview={({ title, subtitle, description, most, topic }) => {
        const wanted = articles.filter((article) => !topic || article.topic === topic);
        const shown = wanted.slice(0, most).map((article) => articleCard({ ...article, publishedAt: article.publishedAt ?? undefined }, timeZone));
        return shown.length ? (
          <ArticleCards isPreview heading={{ title: title.trim() || standardTitle, eyebrow: subtitle.trim(), description: description.trim() }} items={shown} allHref={wanted.length > shown.length || topic ? "/journal" : undefined} />
        ) : (
          <PreviewHint>{articles.length ? "There is no article about this topic yet." : "Write an article first. Until then, your customers do not see this part."}</PreviewHint>
        );
      }}
    >
      {({ most, topic }, change) => (
        <Panel title="Which articles" hint="The newest ones. A new article takes its place here by itself.">
          <div className="space-y-5 p-4 sm:p-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Select label="Topic" value={topic} onChange={(value) => change({ topic: value })} options={[["", "All topics"], ...[...new Set([...(data?.topics ?? []), ...(topic ? [topic] : [])])].map((each): [string, string] => [each, each])]} />
              <Select label="How many at most" value={String(most)} onChange={(value) => change({ most: Number(value) })} options={Array.from({ length: mostArticles - 1 }, (_, index): [string, string] => [String(index + 2), String(index + 2)])} />
            </div>
            <Link href="/journal" className="inline-flex min-h-11 items-center text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">Write or change articles</Link>
          </div>
        </Panel>
      )}
    </ShopBlockPage>
  );
}
