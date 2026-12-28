import { Monitor, Smartphone } from "lucide-react";
import { useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { FormSection } from "../components/formParts";
import { RowButton } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { when } from "../orders/steps";

export type SignedInDevice = { id: string; device: string; seenAt: string; createdAt: string; isThis: boolean };

export function Devices({ devices, reload }: { devices: SignedInDevice[]; reload: () => Promise<unknown> }) {
  const toast = useAdminToast();
  const [isBusy, setIsBusy] = useState(false);
  const isListed = devices.some(({ isThis }) => isThis);
  const others = devices.filter(({ isThis }) => !isThis);

  const end = async (request: () => Promise<unknown>, done: string) => {
    setIsBusy(true);
    try {
      await request();
      toast.success(done);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This did not work. Please try again."));
    } finally {
      await reload();
      setIsBusy(false);
    }
  };

  const endAll = async () => {
    if (!(await ask({ title: "Sign out everywhere else?", text: "Only this device stays signed in. The others also hear nothing about new orders until somebody signs in there again.", yes: "Sign out the others", danger: true }))) return;
    void end(() => apiFetch("/api/auth/sessions/end-others", { method: "POST" }), "All other devices are signed out.");
  };

  return (
    <FormSection title="Where you are signed in" text="Do you see a device that is not yours, or did you lose one? Sign it out, then choose a new password.">
      <ul className="divide-y divide-zinc-800">
        {devices.map(({ id, device, seenAt, createdAt, isThis }) => {
          const Icon = /phone|ipad|tablet/i.test(device) ? Smartphone : Monitor;
          return (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0">
              <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-zinc-900 text-zinc-400"><Icon className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1 basis-40 text-sm leading-6">
                <p className="break-words text-base font-semibold text-strong">{device || "A device"}</p>
                <p className={isThis ? "text-emerald-300" : "text-zinc-400"}>{isThis ? "This device" : `Last used: ${when(seenAt)}`}</p>
                <p className="text-zinc-400">Signed in: {when(createdAt)}</p>
              </div>
              {isThis ? null : <RowButton danger disabled={isBusy} onClick={() => void end(() => apiFetch(`/api/auth/sessions/${id}`, { method: "DELETE" }), `${device || "The device"} is signed out.`)}>Sign out</RowButton>}
            </li>
          );
        })}
      </ul>
      {isListed ? null : <p className="text-sm leading-6 text-zinc-400">This device signed in before there was a list. Sign out and in again, and it stands here too.</p>}
      {isListed && others.length > 1 ? <RowButton danger disabled={isBusy} onClick={() => void endAll()}>Sign out everywhere else</RowButton> : null}
    </FormSection>
  );
}
