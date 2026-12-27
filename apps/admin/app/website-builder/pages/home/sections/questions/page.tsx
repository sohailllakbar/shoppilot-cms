"use client";

import { mostQuestions, questionsOf, readQuestions, type QuestionsSettings } from "@shoppilot/shared";
import { Questions } from "@shoppilot/shared/react";
import Link from "next/link";
import { Select } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { useData } from "../../../../../lib/useData";
import { PreviewHint, ShopBlockPage } from "../ShopBlockPage";

const standardTitle = "Questions and answers";
const topics: Array<[string, string]> = [["", "All topics"], ["products", "Products"], ["orders", "Orders"], ["shipping", "Delivery"], ["returns", "Returns"], ["payments", "Payment"], ["account", "Account"], ["general", "General"]];

export default function QuestionsPage() {
  const { data } = useData<{ faqs: Array<{ _id: string; question: string; answer: string; category: string }> }>("/api/faqs?isActive=true&limit=100&sortBy=sortOrder&sortOrder=asc");
  const faqs = data?.faqs ?? [];

  return (
    <ShopBlockPage<QuestionsSettings>
      type="faqs"
      standardTitle={standardTitle}
      words="all"
      place={85}
      empty={readQuestions({})}
      read={(section) => readQuestions(section.settings)}
      write={({ most, topic }) => ({ settings: { most, topic } })}
      problemOf={() => ""}
      preview={({ title, subtitle, description, ...settings }) => {
        const { shown, hasMore } = questionsOf(faqs, settings);
        return shown.length ? (
          <Questions isPreview heading={{ title: title.trim() || standardTitle, eyebrow: subtitle.trim(), description: description.trim() }} items={shown.map(({ _id, question, answer }) => ({ id: _id, question, answer }))} allHref={hasMore ? "/faqs" : undefined} />
        ) : (
          <PreviewHint>{faqs.length ? "There is no question about this topic yet." : "Write a question first. Until then, your customers do not see this part."}</PreviewHint>
        );
      }}
    >
      {({ most, topic }, change) => (
        <Panel title="Which questions" hint="They come from your list of questions, in the same order.">
          <div className="space-y-5 p-4 sm:p-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Select label="Topic" value={topic} onChange={(value) => change({ topic: value })} options={topics} />
              <Select label="How many at most" value={String(most)} onChange={(value) => change({ most: Number(value) })} options={Array.from({ length: mostQuestions - 1 }, (_, index): [string, string] => [String(index + 2), String(index + 2)])} />
            </div>
            <Link href="/faqs" className="inline-flex min-h-11 items-center text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">Write or change questions</Link>
          </div>
        </Panel>
      )}
    </ShopBlockPage>
  );
}
