"use client";

import { withSign } from "@shoppilot/shared";
import { useId, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AnalyticsTrendPoint } from "../analytics/types";
import { chartColours } from "../lib/chartColours";

type Metric = "revenue" | "orders";

const metricOptions: Array<{ key: Metric; label: string }> = [
  { key: "revenue", label: "Sales" },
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
  const [chosen, setMetric] = useState<Metric | null>(null);
  // New orders are not a sale yet. A flat line would hide them, so the chart shows the orders then.
  const metric = chosen ?? (points.some((point) => point.revenue > 0) || !points.some((point) => point.orders > 0) ? "revenue" : "orders");
  const tableId = useId();
  const formatValue = (value: number) => (metric === "revenue" ? withSign(currencySymbol, compactNumber(value)) : compactNumber(value));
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
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition ${
                metric === option.key ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-zinc-400">{granularity === "hour" ? "By hour" : "By day"}</p>
      </div>

      <div className="mt-5 h-56 sm:h-64">
        {loading ? (
          <div className="h-full animate-pulse rounded-2xl bg-zinc-800/60" />
        ) : !hasData ? (
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 text-center">
            <p className="font-semibold text-strong">No orders in these days</p>
            <p className="mt-1 max-w-xs text-sm text-zinc-400">Choose more days above, or come back when orders arrive.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={chartColours.mark} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={chartColours.mark} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={chartColours.line} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="label" stroke={chartColours.words} fontSize={12} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis stroke={chartColours.words} fontSize={12} tickLine={false} axisLine={false} width={44} allowDecimals={false} tickFormatter={(value: number) => compactNumber(value)} />
              <Tooltip
                cursor={{ stroke: chartColours.pointer }}
                contentStyle={chartColours.window}
                labelStyle={chartColours.windowTitle}
                itemStyle={chartColours.windowText}
                formatter={(value) => [formatValue(typeof value === "number" ? value : Number(value ?? 0)), metric === "revenue" ? "Sales" : "Orders"]}
              />
              <Area type="monotone" dataKey={metric} stroke={chartColours.mark} strokeWidth={2} fill="url(#trendFill)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Screen-reader-only data table — same points the chart renders visually, so the trend is available without relying on the chart's shapes/colors. */}
      <table id={tableId} className="sr-only">
        <caption>{metric === "revenue" ? "Sales" : "Orders"} by {granularity === "hour" ? "hour" : "day"}</caption>
        <thead>
          <tr>
            <th scope="col">{granularity === "hour" ? "Hour" : "Day"}</th>
            <th scope="col">{metric === "revenue" ? "Sales" : "Orders"}</th>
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
