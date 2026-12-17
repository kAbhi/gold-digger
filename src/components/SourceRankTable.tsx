"use client";

import Link from "next/link";
import { ComparisonRow, Purity } from "@/types";

interface SourceRankTableProps {
  rows: ComparisonRow[];
  purity: Purity;
}

function formatPrice(value: number): string {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDiff(value: number): string {
  if (value === 0) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}₹${Math.abs(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatPct(value: number): string {
  if (value === 0) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${(value * 100).toFixed(2)}%`;
}

export default function SourceRankTable({ rows, purity }: SourceRankTableProps) {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-gray-500">No price data available.</p>
    );
  }

  return (
    <>
      {/* Desktop table — hidden below md */}
      <div className="hidden md:block overflow-hidden rounded-lg border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-500 w-12">Rank</th>
              <th className="px-4 py-3 font-medium text-gray-500">Source</th>
              <th className="px-4 py-3 font-medium text-gray-500 text-right">Price (₹/g)</th>
              <th className="px-4 py-3 font-medium text-gray-500 text-right">Diff (₹)</th>
              <th className="px-4 py-3 font-medium text-gray-500 text-right">Diff (%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row, index) => {
              const isCheapest = index === 0;
              return (
                <tr
                  key={row.source.id}
                  className="bg-white hover:bg-gray-50 transition-colors"
                >
                  <td className="px-4 py-3 text-gray-500">{index + 1}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/source/${row.source.id}`}
                      className="font-medium text-gray-900 hover:text-blue-600 transition-colors"
                    >
                      {row.source.name}
                    </Link>
                    {isCheapest && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                        Cheapest
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">
                    {formatPrice(row.prices[purity])}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-500">
                    {formatDiff(row.diffFromCheapest[purity])}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-500">
                    {formatPct(row.pctDiffFromCheapest[purity])}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile card layout — hidden at md and above */}
      <div className="md:hidden flex flex-col gap-3">
        {rows.map((row, index) => {
          const isCheapest = index === 0;
          return (
            <Link
              key={row.source.id}
              href={`/source/${row.source.id}`}
              className="block rounded-lg border border-gray-200 bg-white p-4 hover:border-blue-300 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 font-medium">#{index + 1}</span>
                  <span className="font-medium text-gray-900">{row.source.name}</span>
                  {isCheapest && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                      Cheapest
                    </span>
                  )}
                </div>
                <span className="font-semibold text-gray-900">
                  {formatPrice(row.prices[purity])}
                </span>
              </div>
              {!isCheapest && (
                <div className="flex gap-4 text-xs text-gray-500">
                  <span>{formatDiff(row.diffFromCheapest[purity])}</span>
                  <span>{formatPct(row.pctDiffFromCheapest[purity])}</span>
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </>
  );
}
