import { useState } from "react";
import { analyticsRangeOptions, type AnalyticsKpis, type AnalyticsRangeKey, type AnalyticsTrend, type MetricWithDelta } from "../analytics/types";
import { useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { Panel } from "./Panel";
import { TrendChart } from "./TrendChart";

/** What the numbers are compared with, so nobody has to count days. Today is always compared up to the same time. */
const before: Record<AnalyticsRangeKey, string> = {
  today: "yesterday at this time",
  yesterday: "the day before",
  last_7_days: "in the 7 days before",
  last_30_days: "in the 30 days before",
  month_to_date: "in the same days last month",
  last_month: "in the month before"
};

const compare = ({ current, previous, deltaPercent }: MetricWithDelta, time: string): { text: string; tone: string } => {
  if (current === previous) return { text: `Same as ${time}`, tone: "text-zinc-400" };
  if (deltaPercent === null) return { text: `Up from 0 ${time}`, tone: "text-emerald-400" };
  return deltaPercent > 0 ? { text: `${deltaPercent}% more than ${time}`, tone: "text-emerald-400" } : { text: `${-deltaPercent}% less than ${time}`, tone: "text-amber-300" };
};

/** Sales for a chosen time: four numbers and one chart. */
export function SalesPanel({ link, className }: { link?: [label: string, href: string]; className?: string }) {
  const [range, setRange] = useState<AnalyticsRangeKey>("last_7_days");
  const { formatMoney, symbol } = useMoney();
  const numbers = useData<AnalyticsKpis>(`/api/analytics/kpis?range=${range}`);
  const trend = useData<AnalyticsTrend>(`/api/analytics/trend?range=${range}`);
  const metrics = numbers.data?.metrics;
  const wholeMoney = (value: number) => formatMoney(Math.round(value));
  const cards: Array<[label: string, metric: MetricWithDelta, format: (value: number) => string]> = metrics
    ? [["Sales", metrics.revenue, wholeMoney], ["Orders", metrics.orders, String], ["New customers", metrics.newCustomers, String], ["Average order", metrics.averageOrderValue, wholeMoney]]
    : [];

  return (
    <Panel
      title="Sales"
      hint="An order counts as a sale once it is delivered."
      className={className}
      link={link}
      error={numbers.error}
      onRetry={() => void numbers.mutate()}
      isLoading={!metrics}
      action={
        <select aria-label="Which days" value={range} onChange={(event) => setRange(event.target.value as AnalyticsRangeKey)} className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base font-semibold text-zinc-200 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm">
          {analyticsRangeOptions.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
        </select>
      }
    >
      <dl className="grid grid-cols-2 gap-px bg-zinc-800 2xl:grid-cols-4">
        {cards.map(([label, metric, format]) => {
          const { text, tone } = compare(metric, before[range]);
          return (
            <div key={label} className="min-w-0 bg-zinc-950 p-4 sm:p-5">
              <dt className="text-sm text-zinc-400">{label}</dt>
              <dd className="mt-1 break-words text-lg font-semibold leading-7 text-strong sm:text-2xl">{format(metric.current)}</dd>
              <dd className={`mt-1 text-xs font-semibold leading-5 ${tone}`}>{text}</dd>
            </div>
          );
        })}
      </dl>
      <div className="border-t border-zinc-800 p-4 sm:p-5">
        {trend.error ? <p role="alert" className="py-6 text-center text-sm text-red-300">The chart could not load.</p> : <TrendChart points={trend.data?.points ?? []} granularity={trend.data?.granularity ?? "day"} currencySymbol={symbol} loading={!trend.data} />}
      </div>
    </Panel>
  );
}
