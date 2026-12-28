"use client";

import { shopLanguages } from "@shoppilot/shared";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, Pager, primaryButton, SearchBox, Tabs } from "../components/listParts";
import { RowButton } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { downloadCsv } from "../lib/csv";
import { storefrontUrl } from "../lib/storefront";
import { refreshData, useData } from "../lib/useData";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import { decodeFile } from "../products/spreadsheet/productFile";
import { inParts, readTextFile, writeTextFile } from "./textFile";
import { TextRow } from "./TextRow";
import { kindNames, type ShopText, type Summary, type TextKind, type TextList } from "./types";

type Show = "missing" | "done" | "all";
const count = (value: number) => new Intl.NumberFormat("en-GB").format(value);
const texts = (value: number) => `${count(value)} ${value === 1 ? "text" : "texts"}`;

export default function TranslationsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Translations />
      </AdminLayout>
    </AuthGuard>
  );
}

function Translations() {
  const { data, error, mutate } = useData<Summary>("/api/translations/summary");
  const language = data?.language;
  return (
    <ListPage isNarrow>
      <PageHead title="Second language" back={["Store settings", "/settings#languages"]} store={language ? ["See it in your store", storefrontUrl(`/${language}`)] : undefined}>
        {language ? <>Your own words in {shopLanguages[language].inEnglish}: names, descriptions, menus. Buttons and the checkout are ready already. What you leave empty shows in your first language.</> : "Your store can speak two languages, and shoppers choose."}
      </PageHead>
      <ListState error={error} problem="Your texts could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isEmpty={!language} empty={<><p>Your store has one language so far.</p><Link href="/settings#languages" className={`mt-5 ${primaryButton}`}>Choose a second language</Link></>}>
        {data && language ? <Texts summary={data} language={language} /> : null}
      </ListState>
    </ListPage>
  );
}

function Texts({ summary, language }: { summary: Summary; language: NonNullable<Summary["language"]> }) {
  const toast = useAdminToast();
  const mayWrite = getStoredUser()?.staffTier !== "viewer";
  const [kind, setKind] = useState<TextKind>(() => summary.kinds.find(({ total, done }) => done < total)?.kind ?? "home");
  const [show, setShow] = useState<Show>("missing");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, mutate, isValidating } = useData<TextList>(`/api/translations?${new URLSearchParams({ kind, show, page: String(page), ...(search ? { search } : {}) })}`);
  // Kept while the owner looks at another list, until everything is saved.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "save" | "assistant" | "file">("");
  const [assistant, setAssistant] = useState<{ written: number; left: number } | null>(null);
  const mustStop = useRef(false);
  const fileBox = useRef<HTMLInputElement>(null);

  const waiting = Object.keys(drafts).length;
  useLeaveWarning(waiting > 0 || busy === "assistant");
  useEffect(() => () => void (mustStop.current = true), []);

  const { total, done } = summary;
  const missing = total - done;
  const second = shopLanguages[language].inEnglish;
  const first = shopLanguages[summary.first].inEnglish;
  const open = (change: () => void) => {
    change();
    setPage(1);
  };

  const saveAll = async (items: Array<{ source: string; text: string }>, by: "hand" | "file") => {
    for (const part of inParts(items)) await apiFetch("/api/translations", { method: "PUT", body: JSON.stringify({ by, items: part }) });
  };

  const save = async () => {
    const saved = drafts;
    setBusy("save");
    try {
      await saveAll(Object.entries(saved).map(([source, text]) => ({ source, text })), "hand");
      // What was typed in the meantime stays.
      setDrafts((now) => Object.fromEntries(Object.entries(now).filter(([source, text]) => saved[source] !== text)));
      toast.success(`${texts(Object.keys(saved).length)} saved. Your store shows ${Object.keys(saved).length === 1 ? "it" : "them"} within a minute.`);
      await refreshData("/api/translations");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const letAssistantWrite = async () => {
    if (!(await ask({ title: `Write ${texts(missing)} in ${second}?`, text: "The assistant writes what is still missing, and changes nothing you wrote. It makes mistakes now and then, so please read the texts afterwards, or ask somebody who speaks the language well.", yes: "Start writing" }))) return;
    mustStop.current = false;
    setBusy("assistant");
    let written = 0;
    setAssistant({ written, left: missing });
    try {
      for (;;) {
        const step = (await apiFetch<{ written: number; left: number }>("/api/translations/write", { method: "POST", body: "{}" })).data;
        written += step?.written ?? 0;
        setAssistant({ written, left: step?.left ?? 0 });
        await refreshData("/api/translations");
        if (!step?.written || !step.left || mustStop.current) {
          toast.success(step?.left ? `${texts(written)} written. ${count(step.left)} are still missing.` : `Done: ${texts(written)} written.`);
          break;
        }
      }
    } catch (cause) {
      toast.error(`${getApiErrorMessage(cause, "The assistant stopped. Please try again.")}${written ? ` ${texts(written)} are written and saved.` : ""}`);
    } finally {
      setBusy("");
      setAssistant(null);
    }
  };

  /** Every text of the shop. The same one can stand in two lists. */
  const readAll = async () => {
    const all = new Map<string, ShopText>();
    for (const each of summary.kinds) {
      for (let next = 1, last = 1; next <= last; next += 1) {
        const list = (await apiFetch<TextList>(`/api/translations?kind=${each.kind}&show=all&limit=200&page=${next}`)).data;
        list?.items.forEach((item) => all.set(item.key, item));
        last = list?.pagination.totalPages ?? 0;
      }
    }
    return [...all.values()];
  };

  const getFile = async () => {
    setBusy("file");
    try {
      downloadCsv(`texts-${language}.csv`, writeTextFile(await readAll(), [first, second]));
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The file could not be made. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const bringFile = async (file: File) => {
    setBusy("file");
    try {
      const { changes, unknown, problem } = readTextFile(decodeFile(await file.arrayBuffer()), await readAll());
      const left = unknown ? ` ${texts(unknown)} in the file ${unknown === 1 ? "is" : "are"} not in your shop any more.` : "";
      if (problem) toast.error(problem);
      else if (!changes.length) toast.success(`Nothing new in this file.${left}`);
      else if (await ask({ title: `Save ${texts(changes.length)} from this file?`, text: `They take the place of what is there now.${left}`, yes: "Save them" })) {
        await saveAll(changes, "file");
        toast.success(`${texts(changes.length)} saved.`);
        await refreshData("/api/translations");
      }
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This file could not be read. Please try again."));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className={`space-y-6 ${waiting ? "pb-20" : ""}`}>
      <section aria-label="How much is ready" className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
        <p className="text-lg font-semibold text-strong">{missing ? `${count(done)} of ${texts(total)} are ready` : `All ${texts(total)} are ready`}</p>
        <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
        {assistant ? (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <p role="status" className="text-sm leading-6 text-zinc-300">The assistant is writing: {count(assistant.written)} done, {count(assistant.left)} to go. Please keep this page open.</p>
            <RowButton onClick={() => { mustStop.current = true; toast.success("It stops after this part."); }}>Stop</RowButton>
          </div>
        ) : mayWrite ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {summary.isAiReady && missing ? <button type="button" disabled={busy !== ""} onClick={() => void letAssistantWrite()} className={`${primaryButton} disabled:opacity-50`}>Let the assistant write the rest</button> : null}
            <RowButton disabled={busy !== ""} onClick={() => void getFile()}>{busy === "file" ? "One moment…" : "Get a file for a translator"}</RowButton>
            <RowButton disabled={busy !== ""} onClick={() => fileBox.current?.click()}>Bring the file back</RowButton>
            <input ref={fileBox} type="file" accept=".csv,text/csv" aria-label="The file from your translator" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void bringFile(file); }} />
          </div>
        ) : null}
      </section>

      <Tabs label="Part of your shop" value={kind} onChange={(next) => open(() => setKind(next))} tabs={summary.kinds.filter((each) => each.total || each.kind === kind).map((each) => [each.kind, kindNames[each.kind], each.total - each.done || undefined])} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBox label="Search in your texts" placeholder="Search in your texts" onSearch={(next) => open(() => setSearch(next))} />
        <Tabs label="Which texts" value={show} onChange={(next) => open(() => setShow(next))} tabs={[["missing", "To write"], ["done", "Written"], ["all", "All"]]} />
      </div>

      <ListState error={error} problem="These texts could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isValidating && busy === ""} isEmpty={!data?.items.length} empty={search ? "No text with these words." : show === "missing" ? "Everything here is written." : show === "done" ? "Nothing is written here yet." : "There is no text here yet."}>
        <ul className={listFrame}>
          {data?.items.map((item) => (
            <TextRow
              key={item.key}
              item={item}
              language={language}
              languageName={second}
              isRtl={shopLanguages[language].isRtl}
              text={drafts[item.source] ?? item.text}
              isReadOnly={!mayWrite}
              onChange={(text) => setDrafts(({ [item.source]: _, ...rest }) => (text === item.text ? rest : { ...rest, [item.source]: text }))}
            />
          ))}
        </ul>
      </ListState>
      {data ? <Pager page={page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}

      {waiting ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-800 bg-zinc-950/95 py-3 backdrop-blur lg:left-[304px]">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3 px-4 sm:px-6">
            <button type="button" disabled={busy !== ""} onClick={() => void save()} className={`${primaryButton} flex-1 disabled:opacity-50 sm:flex-none`}>{busy === "save" ? "Saving…" : `Save ${texts(waiting)}`}</button>
            <span className="text-sm text-amber-300">Not saved yet</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
