"use client";

import { BellRing, ChevronDown, Share } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useAdminToast } from "../components/AdminToast";
import { primaryButton } from "../components/listParts";
import { RowButton, Toggle } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getImpersonatorSession, getStoredUser } from "../lib/auth";
import { canHearNews, devicesPath, install, isApplePhone, isInstalled, readInstallOffer, silenceThisDevice, thisEndpoint, thisKind, turnNewsOn, watchInstallOffer, type NewsDevice, type NewsDevices, type NewsKind } from "../lib/phoneNews";
import { useData } from "../lib/useData";
import { when } from "../orders/steps";

const kinds: Array<[NewsKind, string]> = [
  ["order", "New orders and returns"],
  ["payment", "Somebody says they have paid"],
  ["contact", "Messages from customers"],
  ["stock", "Something is nearly sold out"],
  ["review", "New reviews"]
];

const box = "rounded-3xl border border-zinc-800 bg-zinc-950";
const Bell = () => <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-300"><BellRing className="h-5 w-5" /></span>;
const title = "A sound for new orders";

/** Still to do, so it stands open. */
const Invitation = ({ children }: { children: ReactNode }) => (
  <section aria-label={title} className={`${box} p-4 sm:p-6`}>
    <div className="flex items-center gap-4">
      <Bell />
      <h2 className="text-lg font-semibold leading-7 text-strong">{title}</h2>
    </div>
    <div className="mt-2 sm:-mt-1 sm:pl-[60px]">{children}</div>
  </section>
);

const Text = ({ children }: { children: ReactNode }) => <p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-400">{children}</p>;

/** The news of the bell as a sound on this phone or computer, also when the admin is closed. */
export function PhoneNews() {
  const toast = useAdminToast();
  const offer = useSyncExternalStore(watchInstallOffer, readInstallOffer, () => null);
  const { data, mutate } = useData<NewsDevices>(devicesPath);
  // undefined: not looked yet.
  const [endpoint, setEndpoint] = useState<string | null>();
  const [isBusy, setIsBusy] = useState(false);
  const [isFresh, setIsFresh] = useState(false);
  const [isBlocked, setIsBlocked] = useState(() => canHearNews() && Notification.permission === "denied");

  useEffect(() => {
    void thisEndpoint().then(setEndpoint, () => setEndpoint(null));
  }, []);

  // Whoever only looks into this shop must not hear its orders ever after.
  if (getImpersonatorSession() || !data || endpoint === undefined) return null;

  const kind = thisKind();
  const mine = data.devices.find((device) => device.endpoint === endpoint);
  const others = data.devices.filter((device) => device !== mine);

  const run = async (work: () => Promise<unknown>, problem = "This did not work. Please try again.") => {
    setIsBusy(true);
    try {
      await work();
      setEndpoint(await thisEndpoint());
      await mutate();
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, problem));
    } finally {
      setIsBusy(false);
    }
  };

  const turnOn = () =>
    run(async () => {
      const answer = await turnNewsOn(data.publicKey, getStoredUser()?.id ?? "");
      setIsBlocked(Notification.permission === "denied");
      setIsFresh(answer === "on");
      if (answer === "on") toast.success(`Done. You hear it on this ${kind} from now on.`);
      // The words of a browser about this are for programmers.
    }, `This browser did not turn it on. Please try another browser on this ${kind}.`);

  const change = (device: NewsDevice, next: NewsKind[]) => {
    const show = (chosen: NewsKind[]): NewsDevices => ({ ...data, devices: data.devices.map((each) => (each.id === device.id ? { ...each, kinds: chosen } : each)) });
    void mutate(show(next), { revalidate: false });
    void run(() => apiFetch(`${devicesPath}/${device.id}`, { method: "PATCH", body: JSON.stringify({ kinds: next }) }));
  };

  const remove = (device: NewsDevice) => run(() => apiFetch(`${devicesPath}/${device.id}`, { method: "DELETE" }));

  const installButton = offer && !isInstalled() ? (
    <RowButton onClick={() => void install().catch(() => undefined)}>{kind === "computer" ? "Install ShopPilot on this computer" : "Put ShopPilot on the home screen"}</RowButton>
  ) : null;

  const list = others.length ? (
    <div className="mt-5 border-t border-zinc-800 pt-4">
      <h3 className="text-sm font-semibold text-zinc-300">{mine ? "Your other devices" : "Your devices"}</h3>
      <ul className="mt-1 divide-y divide-zinc-800">
        {others.map((device) => (
          <li key={device.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
            <span className="min-w-0 text-sm leading-6">
              <span className="block break-words font-semibold text-zinc-200">{device.name || "A device"}</span>
              <span className="block text-zinc-500">Opened last: {when(device.seenAt)}</span>
            </span>
            <RowButton disabled={isBusy} onClick={() => void remove(device)}>Turn off<span className="sr-only"> on {device.name || "this device"}</span></RowButton>
          </li>
        ))}
      </ul>
    </div>
  ) : null;

  if (mine) {
    // One line, so that the news itself stands at the top. Open right after it was turned on.
    return (
      <details open={isFresh} className={`group ${box}`}>
        <summary className="flex cursor-pointer list-none items-center gap-4 rounded-3xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 sm:px-6 [&::-webkit-details-marker]:hidden">
          <Bell />
          <span className="min-w-0 flex-1 text-base font-semibold leading-6 text-strong">The sound is on for this {kind}</span>
          <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-zinc-500 transition group-open:rotate-180" />
        </summary>
        <div className="px-4 pb-4 sm:px-6 sm:pb-6 sm:pl-[84px]">
          <Text>You hear it also when ShopPilot is closed. About what?</Text>
          <div className="mt-4 max-w-md space-y-1">
            {kinds.map(([each, label]) => (
              <Toggle key={each} label={label} checked={mine.kinds.includes(each)} onChange={(isOn) => change(mine, kinds.map(([other]) => other).filter((other) => (other === each ? isOn : mine.kinds.includes(other))))} />
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <RowButton disabled={isBusy} onClick={() => void run(async () => {
              await apiFetch(`${devicesPath}/${mine.id}/try`, { method: "POST" });
              toast.success("Sent. It should be here in a moment.");
            })}>Try it</RowButton>
            {installButton}
            <RowButton disabled={isBusy} onClick={() => void run(silenceThisDevice)}>Turn off</RowButton>
          </div>
          {list}
        </div>
      </details>
    );
  }

  // An iPhone gives news only to apps on the home screen.
  if (isApplePhone() && !isInstalled()) {
    return (
      <Invitation>
        <Text>First put ShopPilot on your home screen. It takes a minute:</Text>
        <ol className="mt-3 max-w-2xl list-decimal space-y-2 pl-5 text-sm leading-6 text-zinc-300 marker:text-zinc-500">
          <li>Tap <Share aria-hidden="true" className="mx-1 inline h-4 w-4 align-text-bottom" /><strong className="text-strong">Share</strong> in your browser.</li>
          <li>Tap <strong className="text-strong">Add to Home Screen</strong>.</li>
          <li>Open ShopPilot from there, sign in, and come back to this page.</li>
        </ol>
        {list}
      </Invitation>
    );
  }

  if (!canHearNews()) {
    return (
      <Invitation>
        <Text>{isApplePhone() ? "This needs iOS 16.4 or newer. You can update it in the settings of your phone." : `This browser cannot do it. Please open ShopPilot in Chrome, Edge or Firefox on this ${kind}.`}</Text>
        {list}
      </Invitation>
    );
  }

  if (isBlocked) {
    return (
      <Invitation>
        <Text>This browser blocks news from ShopPilot. Tap the sign beside the address, allow notifications, and open this page again.</Text>
        {list}
      </Invitation>
    );
  }

  return (
    <Invitation>
      <Text>This {kind} makes a sound and shows who ordered, also when ShopPilot is closed. You choose what you hear about.</Text>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={isBusy} onClick={() => void turnOn()} className={`${primaryButton} disabled:opacity-60`}>{isBusy ? "One moment…" : `Turn it on for this ${kind}`}</button>
        {installButton}
      </div>
      {list}
    </Invitation>
  );
}
