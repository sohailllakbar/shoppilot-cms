"use client";

import { useState, type FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { AuthGuard } from "../../components/AuthGuard";
import { SaveBar } from "../../components/formParts";
import { listFrame, ListPage, ListState, PageHead, Pager, SearchBox, Tabs } from "../../components/listParts";
import { getApiErrorMessage } from "../../lib/api";
import { getStoredUser } from "../../lib/auth";
import { useData } from "../../lib/useData";
import { useLeaveWarning } from "../../lib/useLeaveWarning";
import { readCost, saveCosts, type NewCost } from "../costText";
import { OldOrders } from "../OldOrders";
import type { CostList } from "../types";
import { CostRow, keyOf } from "./CostRow";

type Show = "all" | "missing";
const asked = (name: string) => (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get(name) ?? "");

export default function CostsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Costs />
      </AdminLayout>
    </AuthGuard>
  );
}

/** One field for each product, so a whole shop is written down in one go. */
function Costs() {
  const toast = useAdminToast();
  const may = getStoredUser()?.staffTier !== "viewer";
  const [show, setShow] = useState<Show>(() => (asked("show") === "missing" ? "missing" : "all"));
  const [startSearch] = useState(() => asked("search"));
  const [search, setSearch] = useState(startSearch);
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useData<CostList>(`/api/earnings/costs?${new URLSearchParams({ show, search, page: String(page), limit: "50" })}`);
  /** What was typed and not saved yet, also from other pages of the list. */
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const [corrected, setCorrected] = useState<NewCost[]>([]);
  const count = Object.keys(typed).length;
  useLeaveWarning(count > 0);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!count) return;
    setIsSaving(true);
    setProblem("");
    try {
      const costs = Object.entries(typed).map(([key, text]): NewCost => {
        const [product = "", variantId = ""] = key.split("/");
        return { product, variantId, cost: readCost(text) };
      });
      let changed: Awaited<ReturnType<typeof saveCosts>> = [];
      for (let start = 0; start < costs.length; start += 200) changed = [...changed, ...(await saveCosts(costs.slice(start, start + 200)))];
      setTyped({});
      setCorrected(changed.map(({ product, variantId, to }) => ({ product, variantId, cost: to })));
      toast.success(count === 1 ? "The cost is saved." : `${count} costs are saved.`);
    } catch (cause) {
      setProblem(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => void save(event)}>
      <ListPage isNarrow>
        <PageHead title="What your products cost" back={["What you earn", "/earnings"]}>
          Write down what you pay for one piece: the price of your supplier, or cloth and sewing together. Shoppers never see it.
        </PageHead>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Tabs<Show> label="Which products" value={show} onChange={(next) => { setShow(next); setPage(1); }} tabs={[["all", "All", data?.counts.all], ["missing", "Without a cost", data?.counts.missing]]} />
          <div className="flex md:w-80"><SearchBox label="Find a product" placeholder="Name or code" start={startSearch} onSearch={(next) => { setSearch(next); setPage(1); }} /></div>
        </div>

        {corrected.length ? <OldOrders onCorrect={() => saveCosts(corrected, true)} onClose={() => setCorrected([])} /> : null}

        <ListState error={error} problem="Your products could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!data?.products.length} empty={search ? `Nothing found for “${search}”.` : show === "missing" ? "Every product has its cost. Well done!" : "You have no products yet."}>
          <ul className={listFrame}>
            {data?.products.map((product) => (
              <CostRow
                key={product._id}
                product={product}
                may={may}
                typed={typed}
                onType={(variantId, text, saved) => setTyped((now) => {
                  const key = keyOf(product._id, variantId);
                  const { [key]: _old, ...others } = now;
                  // Back to what it was: there is nothing to save.
                  return readCost(text) === saved ? (text.trim() && String(saved) !== text ? { ...others, [key]: text } : others) : { ...others, [key]: text };
                })}
              />
            ))}
          </ul>
        </ListState>
        {data ? <Pager page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
      </ListPage>
      {may && (count || problem) ? <SaveBar label={count === 1 ? "Save 1 cost" : `Save ${count} costs`} isSaving={isSaving} error={problem} isDirty={count > 0} /> : null}
    </form>
  );
}
