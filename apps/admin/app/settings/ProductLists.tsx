import { useState } from "react";
import { RowButton } from "../components/simpleForm";
import { storefrontUrl } from "../lib/storefront";

/** The addresses only work on the store's own web server, so the owner gets a hint while it is not online yet. */
export function ProductLists() {
  const [copied, setCopied] = useState("");
  const lists = [
    { name: "Facebook and Instagram", address: storefrontUrl("/products-meta.xml"), where: "Meta Commerce Manager: Catalog, Data sources, Data feed." },
    { name: "Google", address: storefrontUrl("/products-google.xml"), where: "Google Merchant Center: Products, Add products from a file." }
  ];
  const isLocal = /^https?:\/\/([^/]*\.)?(localhost|127\.0\.0\.1)(:|\/|$)/.test(lists[0]!.address);
  const copy = (address: string) => void navigator.clipboard.writeText(address).then(() => setCopied(address), () => setCopied(""));

  return (
    <div className="space-y-5 border-t border-zinc-800 pt-5">
      <div>
        <h3 className="font-semibold text-strong">Your product list</h3>
        <p className="mt-1 text-sm leading-6 text-zinc-400">Give these companies the address once. They read it again by themselves, always with your prices, sales and stock of that moment. Hidden products and products without a photo are left out.</p>
      </div>
      {lists.map(({ name, address, where }) => (
        <div key={name}>
          <p className="text-sm font-semibold text-zinc-300">{name}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="min-w-0 flex-1 basis-60 select-all break-all rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm leading-6 text-zinc-300">{address}</span>
            <RowButton onClick={() => copy(address)}>{copied === address ? "Copied" : "Copy"}</RowButton>
          </div>
          <p className="mt-1.5 text-sm leading-6 text-zinc-400">{where}</p>
        </div>
      ))}
      <p role="status" className="sr-only">{copied ? "The address is copied." : ""}</p>
      {isLocal ? <p className="text-sm leading-6 text-amber-300">Your store is only on this computer now. The addresses work when it is online.</p> : null}
    </div>
  );
}
