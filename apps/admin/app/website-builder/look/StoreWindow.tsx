"use client";

import { heroPreviewViewport, type StoreDress } from "@shoppilot/shared";
import { useEffect, useRef, useState } from "react";
import { Panel } from "../../dashboard/Panel";
import { storefrontUrl } from "../../lib/storefront";

type Device = "mobile" | "desktop";

const choiceClass = (isOn: boolean) => `min-h-10 rounded-lg px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${isOn ? "bg-emerald-500 text-zinc-950" : "text-zinc-300 hover:text-strong"}`;

type StoreWindowProps = {
  dress: StoreDress;
  productSlug: string;
  /** Another store than the one of the person who is signed in. */
  address?: (path: string) => string;
  title?: string;
  hint?: string;
  /** Other pages than the usual three. */
  pages?: Array<[path: string, label: string]>;
};

/** The real store in a window. It puts on what is chosen here, for this window only. */
export function StoreWindow({ dress, productSlug, address = storefrontUrl, title = "Your store in this look", hint = "You can scroll and tap in it. Your customers see a new look only after you save.", pages: ownPages }: StoreWindowProps) {
  const [device, setDevice] = useState<Device>("mobile");
  const [path, setPath] = useState("/");
  const source = address(path);
  const [state, setState] = useState<"waiting" | "ready" | "silent">("waiting");
  const [room, setRoom] = useState(0);
  const slot = useRef<HTMLDivElement>(null);
  const store = useRef<HTMLIFrameElement>(null);
  const wanted = useRef(dress);
  wanted.current = dress;
  const pages = ownPages ?? [["/", "Home"], ["/products", "List"], ...(productSlug ? [[`/products/${productSlug}`, "Product"]] : [])] as Array<[string, string]>;

  const tell = () => store.current?.contentWindow?.postMessage({ type: "shoppilot-try-look", dress: wanted.current }, "*");

  useEffect(() => {
    const listen = ({ source, data }: MessageEvent) => {
      if (source !== store.current?.contentWindow || data?.type !== "shoppilot-ready-for-look") return;
      setState("ready");
      tell();
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);

  useEffect(tell, [dress]);

  useEffect(() => {
    setState("waiting");
    const timer = window.setTimeout(() => setState((now) => (now === "waiting" ? "silent" : now)), 15_000);
    return () => window.clearTimeout(timer);
  }, [source]);

  useEffect(() => {
    if (!slot.current) return;
    const watcher = new ResizeObserver(([entry]) => setRoom(entry?.contentRect.width ?? 0));
    watcher.observe(slot.current);
    return () => watcher.disconnect();
  }, []);

  const { width, height } = heroPreviewViewport[device];
  const scale = room ? Math.min(1, room / width) : 1;

  return (
    <Panel
      title={title}
      className="xl:sticky xl:top-6"
      action={
        <div className="flex flex-wrap gap-2">
          {pages.length > 1 ? (
            <div role="group" aria-label="Page" className="flex rounded-xl border border-zinc-700 p-1">
              {pages.map(([value, label]) => <button key={value} type="button" aria-pressed={path === value} onClick={() => setPath(value)} className={choiceClass(path === value)}>{label}</button>)}
            </div>
          ) : null}
          <div role="group" aria-label="Show it on" className="flex rounded-xl border border-zinc-700 p-1">
            {([["mobile", "Phone"], ["desktop", "Computer"]] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={device === value} onClick={() => setDevice(value)} className={choiceClass(device === value)}>{label}</button>)}
          </div>
        </div>
      }
    >
      <div className="p-4 sm:p-5">
        <div ref={slot}>
          <div className="relative mx-auto overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900" style={{ width: width * scale, height: Math.min(height, 780 / scale) * scale }}>
            <iframe
              ref={store}
              key={source}
              src={source}
              title="Your store"
              className="block border-0"
              style={{ width, height: Math.min(height, 780 / scale), transform: `scale(${scale})`, transformOrigin: "top left", opacity: state === "ready" ? 1 : 0, transition: "opacity .2s" }}
            />
            {state === "ready" ? null : (
              <p role="status" className="absolute inset-0 grid place-items-center px-6 text-center text-sm leading-6 text-zinc-400">
                {state === "waiting" ? "The store opens…" : "Your store does not answer right now. The small pictures of each look are right, and you can save as usual."}
              </p>
            )}
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-zinc-400">{hint}</p>
      </div>
    </Panel>
  );
}
