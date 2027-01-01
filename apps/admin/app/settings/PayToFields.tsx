import { habitsOf, type PayToAccount } from "@shoppilot/shared";
import { Area, Input, RowButton, Select } from "../components/simpleForm";

const most = 6;

type PayToFieldsProps = { /** People send money in other ways in each one. */ country: string; accounts: PayToAccount[]; note: string; onChange: (changes: { payTo?: PayToAccount[]; payNote?: string }) => void };

/** The accounts shoppers can send money to. Each one has its own place, so its number can be copied with one tap. */
export function PayToFields({ country, accounts, note, onChange }: PayToFieldsProps) {
  const { wallets, account: accountName } = habitsOf(country);
  // PayPal and its like go by an email address. Easypaisa and bKash go by a phone number.
  const isPhoneWallet = !wallets.includes("PayPal");
  const walletName = isPhoneWallet ? "A mobile wallet" : `${wallets[0]} or something like it`;
  const hasWallets = wallets.length > 0 || accounts.some(({ kind }) => kind === "wallet");
  const change = (at: number, changes: Partial<PayToAccount>) => onChange({ payTo: accounts.map((account, index) => (index === at ? { ...account, ...changes } : account)) });
  const add = (kind: PayToAccount["kind"]) => onChange({ payTo: [...accounts, { kind, name: "", title: accounts.at(-1)?.title ?? "", number: "" }] });

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800 p-4 sm:p-5">
      <p className="text-sm leading-6 text-zinc-400">Shoppers see these after they order. They copy the number with one tap, and write the number of the transfer to you.</p>
      {accounts.map((account, index) => {
        const isWallet = account.kind === "wallet";
        return (
          <div key={index} role="group" aria-label={account.name || `Account ${index + 1}`} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="What is it?" value={account.kind} onChange={(kind) => change(index, { kind: kind as PayToAccount["kind"] })} options={[["bank", "A bank account"], ...(hasWallets ? [["wallet", walletName] as [string, string]] : [])]} />
              <Input label={isWallet ? (isPhoneWallet ? "Which wallet?" : "Which one?") : "Which bank?"} list={isWallet ? wallets : undefined} value={account.name} onChange={(name) => change(index, { name })} />
              <Input label="Name on the account" value={account.title} onChange={(title) => change(index, { title })} />
              <Input label={isWallet ? (isPhoneWallet ? "Mobile number" : "Email, phone or name there") : accountName} value={account.number} onChange={(number) => change(index, { number })} />
            </div>
            <div className="flex justify-end"><RowButton danger onClick={() => onChange({ payTo: accounts.filter((_, each) => each !== index) })}>Take it away</RowButton></div>
          </div>
        );
      })}
      {accounts.length < most ? (
        <div className="flex flex-wrap gap-2">
          <RowButton onClick={() => add("bank")}>Add a bank account</RowButton>
          {hasWallets ? <RowButton onClick={() => add("wallet")}>{isPhoneWallet ? "Add a mobile wallet" : `Add ${wallets[0]} or something like it`}</RowButton> : null}
        </div>
      ) : null}
      <Area label="Anything else they should know (optional)" rows={2} value={note} onChange={(payNote) => onChange({ payNote })} />
      {accounts.length ? <p className="text-sm font-semibold leading-6 text-amber-300">Please read every number once more. Money on a wrong account is hard to get back.</p> : null}
    </div>
  );
}
