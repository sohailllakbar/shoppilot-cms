import { useState } from "react";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { Area, Input, RowButton } from "../../components/simpleForm";
import { Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { refreshData } from "../../lib/useData";
import { useLeaveWarning } from "../../lib/useLeaveWarning";
import type { CustomerResponse } from "../types";

const readTags = (text: string) => [...new Set(text.split(",").map((tag) => tag.trim()).filter(Boolean))];

/** What only the shop sees: notes, tags, a newer phone number, and whether the account may sign in. */
export function CustomerNotes({ customer, onSaved }: { customer: CustomerResponse["customer"]; onSaved: (answer: CustomerResponse) => void }) {
  const toast = useAdminToast();
  const [phone, setPhone] = useState(customer.phone);
  const [tags, setTags] = useState(customer.tags.join(", "));
  const [notes, setNotes] = useState(customer.notes);
  const [isBusy, setIsBusy] = useState(false);
  const isChanged = phone !== customer.phone || notes !== customer.notes || readTags(tags).join() !== customer.tags.join();
  useLeaveWarning(isChanged);

  const save = async (change: { phone?: string; tags?: string[]; notes?: string; isBlocked?: boolean; noMessages?: boolean }, done: string) => {
    setIsBusy(true);
    try {
      const { data } = await apiFetch<CustomerResponse>(`/api/customers/email/${encodeURIComponent(customer.key)}`, { method: "PATCH", body: JSON.stringify(change) });
      if (data) onSaved(data);
      if (change.noMessages !== undefined) for (const list of ["/api/day-messages", "/api/left-bags"]) void refreshData(list);
      toast.success(done);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  const block = async () => {
    if (!(await ask({ title: `Block ${customer.name}?`, text: "They are signed out now and cannot sign in again. They can still order without an account. You can allow them again at any time.", yes: "Block", danger: true }))) return;
    await save({ isBlocked: true }, "Blocked. They cannot sign in.");
  };

  return (
    <Panel title="Your notes" hint="Only you and your team see this.">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save({ phone: phone.trim(), tags: readTags(tags), notes: notes.trim() }, "Saved.");
        }}
        className="space-y-4 p-4 sm:p-5"
      >
        <Area label="Notes" placeholder="Call before 5 pm. Likes blue." value={notes} onChange={setNotes} />
        <Input label="Tags" hint="With a comma between them. You can search for them." placeholder="wholesale, family" value={tags} onChange={setTags} />
        <Input label="Phone number" value={phone} onChange={setPhone} />
        <button type="submit" disabled={isBusy || !isChanged} className="min-h-11 w-full rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">{isBusy ? "Saving…" : "Save"}</button>
      </form>
      {customer.isBlocked ? null : (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 p-4 text-sm leading-6 text-zinc-400 sm:p-5">
          <p>{customer.noMessages ? "Does not want messages." : "Can get messages of the day."}</p>
          {customer.noMessages ? <RowButton disabled={isBusy} onClick={() => void save({ noMessages: false }, "You can write to them again.")}>Allow again</RowButton> : <RowButton disabled={isBusy} onClick={() => void save({ noMessages: true }, "They get no more messages. News about their own orders still comes.")}>They said no</RowButton>}
        </div>
      )}
      {customer.hasAccount ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 p-4 text-sm leading-6 text-zinc-400 sm:p-5">
          <p>{customer.isBlocked ? "This account is blocked." : "Has an account."}</p>
          {customer.isBlocked ? <RowButton disabled={isBusy} onClick={() => void save({ isBlocked: false }, "They can sign in again.")}>Allow again</RowButton> : <RowButton danger disabled={isBusy} onClick={() => void block()}>Block</RowButton>}
        </div>
      ) : null}
    </Panel>
  );
}
