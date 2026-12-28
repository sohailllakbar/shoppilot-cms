import { useState } from "react";
import { primaryButton } from "../components/listParts";
import { RowButton } from "../components/simpleForm";

/** Shown once: the server keeps them only in a form that nobody can read again. */
export function SpareCodes({ codes, email, onKept }: { codes: string[]; email: string; onKept: () => void }) {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const text = `Spare codes for ${window.location.origin}\n${email}\nEach code works one time.\n\n${codes.join("\n")}\n`;
  const copy = () => void navigator.clipboard.writeText(text).then(() => setCopied("yes"), () => setCopied("no"));
  const save = () => {
    const address = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: address, download: "shoppilot-spare-codes.txt" }).click();
    setTimeout(() => URL.revokeObjectURL(address), 1000);
  };

  return (
    <div role="status" className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-strong">Now keep your spare codes</h3>
        <p className="mt-1 text-sm leading-6 text-zinc-400">Is your phone lost or broken? Then one of these lets you in. Write them on paper or keep the file in a safe place, not only on this phone. You see them only once.</p>
      </div>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-1 rounded-2xl bg-zinc-900 p-4 font-mono text-base font-semibold text-strong min-[380px]:grid-cols-2 sm:p-5">
        {codes.map((code) => <li key={code} className="select-all leading-8">{code}</li>)}
      </ul>
      {copied === "no" ? <p role="alert" className="text-sm leading-6 text-amber-200">Your browser did not let us copy. Please select the codes above.</p> : null}
      <div className="flex flex-wrap gap-2">
        <RowButton onClick={copy}>{copied === "yes" ? "Copied" : "Copy"}</RowButton>
        <RowButton onClick={save}>Save as a file</RowButton>
      </div>
      <button type="button" onClick={onKept} className={`${primaryButton} w-full sm:w-auto`}>I have kept them</button>
    </div>
  );
}
