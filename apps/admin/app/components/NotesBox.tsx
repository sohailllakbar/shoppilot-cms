import { useState } from "react";
import { Panel } from "../dashboard/Panel";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import { Area } from "./simpleForm";

/** Notes about an order, a message, a return: only the shop sees them. Give it a `key`, so another record starts with its own. */
export function NotesBox({ value, placeholder, isBusy, onSave }: { value: string; placeholder: string; isBusy: boolean; onSave: (notes: string) => Promise<boolean> }) {
  const [notes, setNotes] = useState(value);
  const isChanged = notes.trim() !== value;
  useLeaveWarning(isChanged);
  return (
    <Panel title="Your notes" hint="Only you and your team see this.">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void onSave(notes.trim());
        }}
        className="space-y-3 p-4 sm:p-5"
      >
        <Area label="Notes" placeholder={placeholder} value={notes} onChange={setNotes} />
        <button type="submit" disabled={isBusy || !isChanged} className="min-h-11 w-full rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">Save</button>
      </form>
    </Panel>
  );
}
