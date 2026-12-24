export type OrderProgressData = {
  status: string;
  createdAt: string;
  /** Missing on orders placed before the dates were kept. */
  statusHistory?: Array<{ status: string; at: string }>;
  tracking?: { courier?: string; number?: string; url?: string };
};

const steps = [
  { label: "Ordered", statuses: ["pending"] },
  { label: "Confirmed", statuses: ["confirmed", "processing"] },
  { label: "Shipped", statuses: ["shipped"] },
  { label: "Delivered", statuses: ["delivered"] }
];

const headlines: Record<string, string> = {
  pending: "We have received your order.",
  confirmed: "Your order is confirmed.",
  processing: "We are preparing your order.",
  shipped: "Your order is on its way.",
  delivered: "Your order was delivered.",
  cancelled: "This order was cancelled."
};

const formatDay = (value: string) => new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short" }).format(new Date(value));

/** Where the order is now, when it got there, and how to follow the parcel. */
export function OrderProgress({ order }: { order: OrderProgressData }) {
  const reached = steps.findIndex((step) => step.statuses.includes(order.status));
  const { courier, number, url } = order.tracking ?? {};
  // The latest time, because an owner can move an order back and forward again.
  const dateOf = (statuses: string[]) => order.statusHistory?.filter((entry) => statuses.includes(entry.status)).at(-1)?.at;

  return (
    <div>
      <p className={`text-sm font-semibold ${order.status === "cancelled" ? "text-red-700" : "text-slate-950"}`}>{headlines[order.status] ?? order.status}</p>

      {reached >= 0 ? (
        <ol className="mt-4 grid grid-cols-4">
          {steps.map((step, index) => {
            const isDone = index <= reached;
            const date = index === 0 ? order.createdAt : isDone ? dateOf(step.statuses) : undefined;
            return (
              <li key={step.label} aria-current={index === reached ? "step" : undefined} className="relative text-center">
                {index > 0 ? <span aria-hidden="true" className={`absolute right-[calc(50%+12px)] top-[11px] h-0.5 w-[calc(100%-24px)] ${isDone ? "bg-brand-ink" : "bg-slate-200"}`} /> : null}
                <span aria-hidden="true" className={`relative mx-auto grid h-6 w-6 place-items-center rounded-full ${isDone ? "bg-brand text-on-brand ring-1 ring-brand-ink" : "border-2 border-slate-200 bg-white"}`}>
                  {isDone ? <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 13 4 4 10-10" /></svg> : null}
                </span>
                <span className={`mt-2 block text-xs ${isDone ? "font-semibold text-slate-950" : "text-slate-500"}`}>{step.label}<span className="sr-only">{isDone ? ", done" : ", not yet"}</span></span>
                {date ? <span className="mt-0.5 block text-xs text-slate-500">{formatDay(date)}</span> : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      {order.status !== "cancelled" && (courier || number || url) ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-slate-50 px-4 py-3 text-sm">
          <p className="min-w-0 text-slate-600">
            {courier || "Tracking number"}
            {number ? <strong className="block select-all break-all font-semibold text-slate-950">{number}</strong> : null}
          </p>
          {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-slate-950 underline underline-offset-4">Follow the parcel</a> : null}
        </div>
      ) : null}
    </div>
  );
}
