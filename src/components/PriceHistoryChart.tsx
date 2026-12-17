"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { format } from "date-fns";
import { PriceSnapshot, SourceId, Purity } from "@/types";

interface PriceHistoryChartProps {
  snapshots: PriceSnapshot[];
  sourceId: SourceId;
}

const PURITY_COLORS: Record<Purity, string> = {
  "999": "#D4A017",   // deep yellow
  "995": "#C47F17",   // amber
  "916": "#E07B39",   // orange
  "750": "#F0A875",   // light orange
};

const PURITY_NAMES: Record<Purity, string> = {
  "999": "24K (999)",
  "995": "995",
  "916": "22K (916)",
  "750": "18K (750)",
};

const PURITIES: Purity[] = ["999", "995", "916", "750"];

export default function PriceHistoryChart({ snapshots, sourceId }: PriceHistoryChartProps) {
  const relevant = snapshots.filter((s) => s.sources[sourceId] !== undefined);

  if (relevant.length < 2) {
    return (
      <p className="py-8 text-center text-sm text-gray-400">
        Not enough history yet — check back after the next refresh
      </p>
    );
  }

  const data = relevant.map((snapshot) => {
    const prices = snapshot.sources[sourceId];
    return {
      time: format(new Date(snapshot.fetchedAt), "dd MMM HH:mm"),
      "999": prices["999"],
      "995": prices["995"],
      "916": prices["916"],
      "750": prices["750"],
    };
  });

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis dataKey="time" tick={{ fontSize: 12, fill: "#57606a" }} />
        <YAxis
          tick={{ fontSize: 12, fill: "#57606a" }}
          tickFormatter={(v: number) => `₹${v.toLocaleString("en-IN")}`}
          width={80}
        />
        <Tooltip
          formatter={(value, name) => [
            typeof value === "number"
              ? `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : String(value),
            PURITY_NAMES[name as Purity] ?? name,
          ]}
        />
        <Legend formatter={(value) => PURITY_NAMES[value as Purity] ?? value} />
        {PURITIES.map((purity) => (
          <Line
            key={purity}
            type="monotone"
            dataKey={purity}
            stroke={PURITY_COLORS[purity]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
