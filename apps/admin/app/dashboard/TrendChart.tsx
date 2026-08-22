"use client";

import { useId, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AnalyticsTrendPoint } from "../analytics/types";

type Metric = "revenue" | "orders";

const metricOptions: Array<{ key: Metric; label: string }> = [
  { key: "revenue", label: "Revenue" },
  { key: "orders", label: "Orders" }
];

const compactNumber = (value: number) =>
  new Intl.NumberFormat("en-PK", { maximumFractionDigits: value >= 1000 ? 1 : 0, notation: value >= 1000 ? "compact" : "standard" }).format(value);

export function TrendChart({
  points,
  granularity,
  currencySymbol,
  loading
}: {
  points: AnalyticsTrendPoint[];
  granularity: "hour" | "day";
  currencySymbol: string;
  loading: boolean;
}) {
  const [metric, setMetric] = useState<Metric>("revenue");
  const tableId = useId();
  const formatValue = (value: number) => (metric === "revenue" ? `${currencySymbol} ${compactNumber(value)}` : compactNumber(value));
  const hasData = points.some((point) => point.revenue > 0 || point.orders > 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/70 p-1">
          {metricOptions.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setMetric(option.key)}
              aria-pressed={metric === option.key}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-[0.1em] transition ${
                metric === option.key ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{granularity === "hour" ? "By hour" : "By day"}</p>
      </div>

      <div className="mt-5 h-64">
        {loading ? (
          <div className="h-full animate-pulse rounded-2xl bg-zinc-900" />
        ) : !hasData ? (
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 text-center">
            <p className="font-semibold text-white">No activity in this range</p>
            <p className="mt-1 max-w-xs text-sm text-zinc-500">Try a wider range, or check back once orders start coming in.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#27272a" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="label" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} width={56} tickFormatter={(value: number) => compactNumber(value)} />
              <Tooltip
                cursor={{ stroke: "#3f3f46" }}
                contentStyle={{ background: "#0d031b", border: "1px solid #27272a", borderRadius: 12, color: "#fff" }}
                labelStyle={{ color: "#a1a1aa", fontSize: 12, fontWeight: 600 }}
                formatter={(value) => [formatValue(typeof value === "number" ? value : Number(value ?? 0)), metric === "revenue" ? "Revenue" : "Orders"]}
              />
              <Area type="monotone" dataKey={metric} stroke="#34d399" strokeWidth={2} fill="url(#trendFill)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Screen-reader-only data table — same points the chart renders visually, so the trend is available without relying on the chart's shapes/colors. */}
      <table id={tableId} className="sr-only">
        <caption>{metric === "revenue" ? "Revenue" : "Orders"} by {granularity === "hour" ? "hour" : "day"}</caption>
        <thead>
          <tr>
            <th scope="col">{granularity === "hour" ? "Hour" : "Day"}</th>
            <th scope="col">{metric === "revenue" ? "Revenue" : "Orders"}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.date}>
              <td>{point.label}</td>
              <td>{formatValue(metric === "revenue" ? point.revenue : point.orders)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
