"use client";

import { useState, type FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { Arrows } from "../components/Arrows";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { FormSection } from "../components/formParts";
import { listFrame, ListPage, ListState, PageHead, primaryButton } from "../components/listParts";
import { Area, Input, RowButton, Select, Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { useData } from "../lib/useData";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import { useOrderedList } from "../lib/useOrderedList";
import type { FAQ, FAQCategory, FAQListResponse } from "./types";

/** The same words as above the questions in the store. */
const topics: Array<[FAQCategory, string]> = [["general", "General"], ["orders", "Orders"], ["shipping", "Delivery"], ["returns", "Returns"], ["payments", "Payment"], ["products", "Products"], ["account", "Your account"], ["technical", "Technical help"], ["other", "Other"]];
const topicName = (topic: FAQCategory) => topics.find(([id]) => id === topic)?.[1] ?? "";

/** What nearly every shopper wants to know. */
const usual: Array<[question: string, topic: FAQCategory]> = [["How long does delivery take?", "shipping"], ["How much is delivery?", "shipping"], ["Can I pay when it arrives?", "payments"], ["Can I send something back?", "returns"], ["Where is my order?", "orders"], ["How do I reach you?", "general"]];

export default function QuestionsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Questions />
      </AdminLayout>
    </AuthGuard>
  );
}

function Questions() {
  const { data, error, mutate } = useData<FAQListResponse>("/api/faqs?page=1&limit=100&sortBy=sortOrder&sortOrder=asc");
  const faqs = data?.faqs ?? [];
  const { isBusy, move, change } = useOrderedList<FAQ>("/api/faqs", faqs, (next) => void mutate((current) => (current ? { ...current, faqs: next } : current), { revalidate: false }), () => mutate());
  /** Which one is open: its id, or a new one with its first words. */
  const [open, setOpen] = useState<string | { question: string; category: FAQCategory } | null>(null);
  const missing = usual.filter(([question]) => !faqs.some((faq) => faq.question.trim().toLowerCase() === question.toLowerCase()));
  const close = () => setOpen(null);
  const done = () => {
    close();
    void mutate();
  };

  return (
    <ListPage>
      <PageHead title="Questions (FAQs)" action={<button type="button" onClick={() => setOpen({ question: "", category: "general" })} className={primaryButton}>Add a question</button>}>What shoppers ask you again and again. Answer it here once, and they buy without waiting for you.</PageHead>

      {open && typeof open === "object" ? (
        <FormSection title="A new question"><QuestionForm key={open.question} start={open} last={faqs.length ? Math.max(...faqs.map(({ sortOrder }) => sortOrder)) + 1 : 0} onDone={done} onCancel={close} /></FormSection>
      ) : null}

      <ListState error={error} problem="Your questions could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isEmpty={!faqs.length} empty="No questions yet. Tap one below, and write your answer.">
        <ul className={listFrame}>
          {faqs.map((faq, index) => (
            <li key={faq._id} className="p-4 sm:p-5">
              {open === faq._id ? <QuestionForm faq={faq} onDone={done} onCancel={close} /> : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:flex-nowrap">
                  <button type="button" onClick={() => setOpen(faq._id)} className="group min-w-0 flex-1 basis-72 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                    <span className="block break-words font-semibold leading-6 text-strong underline-offset-4 group-hover:underline">{faq.question}</span>
                    <span className="line-clamp-2 break-words text-sm leading-6 text-zinc-400">{faq.answer}</span>
                    <span className="block text-sm leading-6 text-zinc-500">{topicName(faq.category)}</span>
                  </button>
                  <div className="ml-auto flex items-center gap-3">
                    <Arrows name={faq.question} index={index} count={faqs.length} isBusy={isBusy} onMove={move} />
                    <Toggle label={faq.isActive ? "Shown" : "Hidden"} name={`Show “${faq.question}” in the store`} checked={faq.isActive} onChange={(isActive) => change(faq, { isActive })} />
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </ListState>

      {data && missing.length ? (
        <section className="px-1">
          <h2 className="text-sm font-semibold text-zinc-300">Shoppers also ask</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {missing.map(([question, category]) => (
              <button key={question} type="button" onClick={() => { setOpen({ question, category }); window.scrollTo({ top: 0 }); }} className="min-h-11 rounded-full border border-zinc-700 px-4 text-left text-sm text-zinc-300 transition hover:border-emerald-500 hover:text-strong">{question}</button>
            ))}
          </div>
        </section>
      ) : null}
    </ListPage>
  );
}

function QuestionForm({ faq, start, last = 0, onDone, onCancel }: { faq?: FAQ; start?: { question: string; category: FAQCategory }; /** The place of a new one: below the others. */ last?: number; onDone: () => void; onCancel: () => void }) {
  const toast = useAdminToast();
  const [form, setForm] = useState({ question: faq?.question ?? start?.question ?? "", answer: faq?.answer ?? "", category: faq?.category ?? start?.category ?? "general" });
  const [isDirty, setIsDirty] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  useLeaveWarning(isDirty);

  const change = (patch: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...patch }));
    setIsDirty(true);
    setError("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const [question, answer] = [form.question.trim(), form.answer.trim()];
    if (question.length < 3) return setError("Write the question.");
    if (!answer) return setError("Write your answer too.");
    setIsBusy(true);
    try {
      await apiFetch(faq ? `/api/faqs/${faq._id}` : "/api/faqs", { method: faq ? "PATCH" : "POST", body: JSON.stringify({ question, answer, category: form.category, ...(faq ? {} : { sortOrder: last }) }) });
      toast.success("Saved.");
      onDone();
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not be saved. Please try again."));
      setIsBusy(false);
    }
  };

  const remove = async () => {
    if (!faq || !(await ask({ title: "Delete this question?", text: `“${faq.question}” is gone from your store, and you cannot undo this.`, yes: "Delete", danger: true }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/faqs/${faq._id}`, { method: "DELETE" });
      onDone();
    } catch (cause) {
      setError(getApiErrorMessage(cause, "The question could not be deleted. Please try again."));
      setIsBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <Input label="Question" placeholder="For example: How long does delivery take?" value={form.question} onChange={(question) => change({ question })} />
      <Area label="Your answer" hint="Short and clear, the way you would say it." value={form.answer} onChange={(answer) => change({ answer })} />
      <Select label="Topic" hint="Shoppers can tap on a topic to see only its questions." value={form.category} onChange={(category) => change({ category: category as FAQCategory })} options={topics} />
      {error ? <p role="alert" className="text-sm font-semibold text-red-300">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={isBusy} className={primaryButton}>{isBusy ? "Saving…" : "Save"}</button>
        <RowButton onClick={onCancel}>Cancel</RowButton>
        {faq ? <span className="ml-auto"><RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete</RowButton></span> : null}
      </div>
    </form>
  );
}
