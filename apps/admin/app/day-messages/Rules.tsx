import { say } from "@shoppilot/shared";
import Link from "next/link";
import { useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { primaryButton } from "../components/listParts";
import { Input, Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { refreshData } from "../lib/useData";

export type DayMessageRules = { review: boolean; reviewAfterDays: number; refill: boolean; refillBeforeDays: number; thanks: boolean; thanksAfterOrders: number };

const limits = { reviewAfterDays: [1, 60], refillBeforeDays: [0, 30], thanksAfterOrders: [1, 50] } as const;
type NumberField = keyof typeof limits;

/** Which messages the shop wants to write, and when. Give it the saved rules as `key`. */
export function Rules({ rules, runningOut, onSaved }: { rules: DayMessageRules; runningOut: number; onSaved: () => void }) {
  const toast = useAdminToast();
  const [form, setForm] = useState({ ...rules, reviewAfterDays: String(rules.reviewAfterDays), refillBeforeDays: String(rules.refillBeforeDays), thanksAfterOrders: String(rules.thanksAfterOrders) });
  const [isSaving, setIsSaving] = useState(false);
  const problemOf = (field: NumberField) => {
    const [least, most] = limits[field];
    const number = Number(form[field]);
    return form[field].trim() && Number.isInteger(number) && number >= least && number <= most ? "" : `Please write a number from ${least} to ${most}.`;
  };
  const isWrong = (Object.keys(limits) as NumberField[]).some(problemOf);
  const isChanged = (Object.keys(rules) as Array<keyof DayMessageRules>).some((key) => String(form[key]) !== String(rules[key]));

  const save = async () => {
    setIsSaving(true);
    try {
      const dayMessages = { ...form, reviewAfterDays: Number(form.reviewAfterDays), refillBeforeDays: Number(form.refillBeforeDays), thanksAfterOrders: Number(form.thanksAfterOrders) };
      await apiFetch("/api/settings", { method: "PATCH", body: JSON.stringify({ dayMessages }) });
      void refreshData("/api/settings");
      toast.success("Saved.");
      onSaved();
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!isWrong) void save();
      }}
      className="space-y-5"
    >
      <div className="space-y-3">
        <Toggle label="How is it? Ask for stars" checked={form.review} onChange={(review) => setForm({ ...form, review })} />
        {form.review ? <Input numeric label={say("How many days after the parcel?")} hint="Give them time to try it. Nobody is asked more than once in two months." value={form.reviewAfterDays} problem={problemOf("reviewAfterDays")} onChange={(reviewAfterDays) => setForm({ ...form, reviewAfterDays })} /> : null}
      </div>
      <div className="space-y-3 border-t border-zinc-800 pt-5">
        <Toggle label="It is nearly empty" checked={form.refill} onChange={(refill) => setForm({ ...form, refill })} />
        {form.refill ? (
          <>
            <Input numeric label="How many days before it is empty?" value={form.refillBeforeDays} problem={problemOf("refillBeforeDays")} onChange={(refillBeforeDays) => setForm({ ...form, refillBeforeDays })} />
            <p className="text-sm leading-6 text-zinc-400">
              {runningOut ? `${runningOut} of your products ${runningOut === 1 ? "says" : "say"} how long one lasts.` : "None of your products says how long one lasts yet, so nobody shows here."} You write it in the <Link href="/products" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">product</Link>, under “More for its page”.
            </p>
          </>
        ) : null}
      </div>
      <div className="space-y-3 border-t border-zinc-800 pt-5">
        <Toggle label="Say thank you" checked={form.thanks} onChange={(thanks) => setForm({ ...form, thanks })} />
        {form.thanks ? <Input numeric label="After how many orders?" hint="With 3, people hear it after their 3rd, 6th and 9th order." value={form.thanksAfterOrders} problem={problemOf("thanksAfterOrders")} onChange={(thanksAfterOrders) => setForm({ ...form, thanksAfterOrders })} /> : null}
      </div>
      <button type="submit" disabled={isSaving || !isChanged || isWrong} className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-60`}>{isSaving ? "Saving…" : "Save"}</button>
    </form>
  );
}
