import { apiBaseUrl, ApiClientError, apiFetch } from "../../lib/api";
import { getToken } from "../../lib/auth";

/** What the first line of a copy says. The rest is only read by the server. */
export type CopyHead = { store: { name: string; slug: string }; madeAt: string; counts: Record<string, number> };
export type OpenedCopy = { store: { _id: string; name: string; slug: string }; counts: Record<string, number>; leftOut: string[]; withoutPassword: number };

export const downloadCopy = async (store: { _id: string; slug: string }) => {
  const response = await fetch(`${apiBaseUrl}/api/stores/${store._id}/copy`, { headers: { Authorization: `Bearer ${getToken() ?? ""}` } }).catch(() => null);
  if (!response) throw new ApiClientError("We could not reach the server. Check your internet connection and try again.", 0);
  if (!response.ok) throw new ApiClientError(((await response.json().catch(() => null)) as { message?: string } | null)?.message ?? "The copy could not be made. Please try again.", response.status);
  // Breaks off with an error when the file does not arrive whole.
  const address = URL.createObjectURL(await response.blob());
  Object.assign(document.createElement("a"), { href: address, download: `${store.slug}-${new Date().toLocaleDateString("en-CA")}.shoppilot` }).click();
  setTimeout(() => URL.revokeObjectURL(address), 1000);
};

const longestHead = 1024 * 1024;

/** Nothing when this is not a copy of a shop. */
export const readCopyHead = async (file: File): Promise<CopyHead | null> => {
  try {
    const reader = file.stream().pipeThrough(new DecompressionStream("gzip")).pipeThrough(new TextDecoderStream()).getReader();
    let text = "";
    while (!text.includes("\n") && text.length < longestHead) {
      const { done, value } = await reader.read();
      if (done) break;
      text += value;
    }
    void reader.cancel().catch(() => undefined);
    const head = JSON.parse(text.slice(0, text.indexOf("\n"))) as { kind?: string; store: CopyHead["store"]; madeAt: { $date: string }; counts: CopyHead["counts"] };
    return head.kind === "shoppilot-shop" ? { store: head.store, madeAt: head.madeAt.$date, counts: head.counts } : null;
  } catch {
    return null;
  }
};

export const openCopy = async (file: File, wish: { name: string; slug: string; withLife: boolean }) =>
  (await apiFetch<OpenedCopy>(`/api/stores/copies?${new URLSearchParams({ name: wish.name, slug: wish.slug, withLife: String(wish.withLife) })}`, { method: "POST", headers: { "Content-Type": "application/gzip" }, body: file })).data!;
