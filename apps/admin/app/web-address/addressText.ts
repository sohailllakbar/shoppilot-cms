export type LineState = "right" | "missing" | "wrong";
export type AddressLine = { type: "CNAME" | "A" | "TXT"; name: string; value: string; state: LineState; found: string[] };
export type OwnAddress = {
  name: string;
  /** Without anything in front: what was bought. */
  bought: string;
  /** "www.noor.pk" for "noor.pk", and the other way round. */
  other: string | null;
  state: "lines" | "proof" | "lock" | "elsewhere" | "open" | "silent";
  openSince: string | null;
  hasStopped: boolean;
  checkedAt: string | null;
  lines: AddressLine[];
};
export type AddressResponse = { canHave: boolean; url: string; oldUrl: string; own: OwnAddress | null };

export const withoutProtocol = (url: string) => url.replace(/^https?:\/\//, "");

/** Where it stands, and what to do now. */
export const stateText = ({ name, bought, state, lines, hasStopped, checkedAt }: OwnAddress): { title: string; text: string; tone: string } => {
  if (state === "open") return { title: `${name} is open`, text: "Shoppers find your shop there, and your emails use it too.", tone: "text-emerald-300" };
  if (state === "silent") return { title: `${name} does not answer right now`, text: "We look again every ten minutes. If it stays like this for three hours, shoppers go to your old address until it works again. Is the name still paid for?", tone: "text-amber-300" };
  const before = hasStopped ? "It stopped working, so shoppers go to your old address for now. " : "";
  if (state === "proof") return { title: "One more line, to show that the name is yours", text: `${before}${name} leads to us already. The last line below says that it belongs to your shop.`, tone: "text-amber-300" };
  if (state === "lock") return { title: "Your lines are right", text: `${before}Now the lock for safe pages (https) is made. Often this takes some minutes, sometimes some hours. Still the same tomorrow? Then ask the person who runs this website to add ${name}.`, tone: "text-sky-300" };
  if (state === "elsewhere") return { title: `${name} opens another website`, text: `${before}Your lines are right, so this can be an old answer that disappears by itself. Is it still there tomorrow? Then look for a "redirect" or "parking" setting at the company where you bought the name, and switch it off.`, tone: "text-amber-300" };
  const missing = lines.filter((line) => line.state !== "right").length;
  if (!checkedAt) return { title: `Two minutes of work for ${bought}`, text: "Sign in at the company where you bought the name. Look for “DNS”. Then write what you see below.", tone: "text-strong" };
  return { title: missing === 1 ? "One line is not right yet" : `${missing} lines are not right yet`, text: `${before}Did you change them just now? Then it takes some minutes, and sometimes a day. We look every ten minutes and tell you when it is open. You can leave this page.`, tone: "text-amber-300" };
};

/** What we saw at this line. */
export const lineText = ({ state, found, type }: AddressLine): { text: string; tone: string } =>
  state === "right"
    ? { text: "Right", tone: "text-emerald-300" }
    : state === "wrong"
      ? { text: type === "TXT" ? "Another text is there. Add this one as a new line." : `Now it says ${found.join(", ")}. Change it, or delete that line.`, tone: "text-amber-300" }
      : { text: "Not there yet", tone: "text-zinc-400" };
