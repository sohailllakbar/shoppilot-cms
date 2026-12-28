import type { ReactNode } from "react";
import { Panel } from "../dashboard/Panel";

export type Device = "mobile" | "tablet" | "desktop";

const devices: Array<[Device, string]> = [["mobile", "Phone"], ["tablet", "Tablet"], ["desktop", "Computer"]];

/** "How it looks", beside every editor on a wide screen and below it on a small one. */
export function PreviewBox({ device, onDevice, top, children }: { device: Device; onDevice: (device: Device) => void; /** Stays in sight above the picture. */ top?: ReactNode; children: ReactNode }) {
  return (
    <Panel
      title="How it looks"
      className="xl:sticky xl:top-24 xl:flex xl:max-h-[calc(100dvh-12rem)] xl:flex-col"
      action={
        <div role="group" aria-label="Show it on" className="flex rounded-xl border border-zinc-700 p-1">
          {devices.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={device === value} onClick={() => onDevice(value)} className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${device === value ? "bg-emerald-500 text-zinc-950" : "text-zinc-300 hover:text-strong"}`}>{label}</button>
          ))}
        </div>
      }
    >
      {top ? <div className="border-b border-zinc-800 p-4 sm:p-5">{top}</div> : null}
      <div className="max-h-[75vh] min-h-0 overflow-y-auto p-4 sm:p-5">{children}</div>
    </Panel>
  );
}
