import { formatMoney, useStoreStatus } from "../lib/storefront";

/** Where to send the money for an unpaid bank-transfer order, and what to write with it. */
export function BankTransferDetails({ orderNumber, amount }: { orderNumber: string; amount: number }) {
  const { settings } = useStoreStatus();
  const details = settings.bankTransferDetails?.trim();

  return (
    <section className="rounded-box border border-amber-300 bg-amber-50 p-5 text-left text-slate-950">
      <h2 className="heading text-lg">Send {formatMoney(amount)} to finish your order</h2>
      {details ? (
        <p className="mt-3 select-text whitespace-pre-line break-words text-base font-medium leading-7">{details}</p>
      ) : (
        <p className="mt-3 text-sm leading-6">Please contact us for our account details.</p>
      )}
      <p className="mt-3 text-sm leading-6 text-slate-700">
        Write <strong className="text-slate-950">{orderNumber}</strong> as the payment note, so we know it is yours.
      </p>
    </section>
  );
}
