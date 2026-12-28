import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import manifest from "../../../admin/app/manifest";
import { newsKinds } from "../models/pushDevice.model.js";

const admin = new URL("../../../admin/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, admin), "utf8");

type Listener = (event: Record<string, unknown>) => void;

/** The helper beside the admin, started as a browser would start it. */
const startHelper = (windows: Array<Record<string, unknown>> = []) => {
  const listeners: Record<string, Listener> = {};
  const shown = vi.fn(async (_title: string, _options: { body: string; tag: string; icon: string; badge: string; data: unknown }) => undefined);
  const opened = vi.fn(async (_address: string) => undefined);
  const badge = vi.fn(async (_count: number) => undefined);
  const self = {
    addEventListener: (name: string, listener: Listener) => void (listeners[name] = listener),
    location: { origin: "https://admin.example" },
    navigator: { setAppBadge: badge },
    registration: { showNotification: shown },
    clients: { matchAll: async () => windows, openWindow: opened }
  };
  runInNewContext(read("public/sw.js"), { self, URL, caches: {}, fetch: vi.fn() });
  const fire = async (name: string, event: Record<string, unknown>) => {
    const work: unknown[] = [];
    listeners[name]!({ ...event, waitUntil: (promise: unknown) => work.push(promise) });
    await Promise.all(work);
  };
  const tap = (data: unknown) => fire("notificationclick", { notification: { close: vi.fn(), data } });
  return { shown, opened, badge, fire, tap };
};

const id = "6a5000000000000000000054";

describe("the admin as an app", () => {
  it("has every picture that it names", () => {
    const { icons = [], shortcuts = [] } = manifest();
    const pictures = [...icons.map(({ src }) => src), ...[...read("public/sw.js").matchAll(/"(\/app\/[\w-]+\.png)"/g)].map(([, src]) => src!)];
    expect(pictures.length).toBeGreaterThanOrEqual(5);
    for (const src of pictures) expect(existsSync(new URL(`public${src}`, admin)), src).toBe(true);
    for (const { url } of shortcuts) expect(existsSync(new URL(`app${url}/page.tsx`, admin)), url).toBe(true);
  });

  it("offers every kind of news that the API knows", () => {
    const offered = [...read("app/notifications/PhoneNews.tsx").matchAll(/^ {2}\["(\w+)", "/gm)].map(([, kind]) => kind);
    expect(offered).toEqual([...newsKinds]);
  });
});

describe("the helper beside the admin", () => {
  it("shows the news, and how many are new", async () => {
    const { shown, badge, fire } = startHelper();
    const news = { title: "New order: Rs 4,500", body: "Ali, 2 pieces.", url: `/orders/${id}`, tag: id, unread: 3 };
    await fire("push", { data: { json: () => news } });
    expect(shown).toHaveBeenCalledWith("New order: Rs 4,500", expect.objectContaining({ body: "Ali, 2 pieces.", tag: id, data: { url: `/orders/${id}`, id } }));
    expect(badge).toHaveBeenCalledWith(3);
  });

  it("still shows something when the news cannot be read, because browsers insist on it", async () => {
    const { shown, fire } = startHelper();
    await fire("push", { data: null });
    expect(shown).toHaveBeenCalledOnce();
  });

  it("opens the order in the window that is there, and lets the page itself go there", async () => {
    const window = { frameType: "top-level", visibilityState: "visible", postMessage: vi.fn(), focus: vi.fn(async () => undefined) };
    const preview = { frameType: "nested", focused: true, postMessage: vi.fn(), focus: vi.fn() };
    const { opened, tap } = startHelper([preview, window]);
    await tap({ url: "/reviews?status=pending", id });
    expect(window.postMessage).toHaveBeenCalledWith({ type: "shoppilot-open", path: `/reviews?status=pending&news=${id}` });
    expect(window.focus).toHaveBeenCalled();
    expect(preview.postMessage).not.toHaveBeenCalled();
    expect(opened).not.toHaveBeenCalled();
  });

  it("opens a new window when there is none, and never another website", async () => {
    const { opened, tap } = startHelper();
    await tap({ url: `/orders/${id}`, id });
    await tap({ url: "https://evil.example/", id });
    await tap({ url: "//evil.example/", id });
    expect(opened.mock.calls).toEqual([[`https://admin.example/orders/${id}?news=${id}`]]);
  });
});
