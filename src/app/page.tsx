"use client";

import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import { Purity, PriceSnapshot, PriceHistory } from "@/types";
import { buildComparisonRows } from "@/lib/comparison-utils";
import PurityTabs from "@/components/PurityTabs";
import SourceRankTable from "@/components/SourceRankTable";
import RefreshButton from "@/components/RefreshButton";

type FetchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; snapshot: PriceSnapshot; history: PriceHistory };

export default function Home() {
  const [fetchState, setFetchState] = useState<FetchState>({ status: "idle" });
  const [activePurity, setActivePurity] = useState<Purity>("999");
  const [lastRefreshed, setLastRefreshed] = useState<string | null>(null);

  const loadPrices = useCallback(async () => {
    setFetchState({ status: "loading" });
    try {
      const res = await fetch("/api/prices");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      const data: { snapshot: PriceSnapshot; history: PriceHistory } =
        await res.json();

      if (Object.keys(data.snapshot.sources).length === 0) {
        setFetchState({
          status: "error",
          message: "All sources failed to fetch prices. Please try again.",
        });
        return;
      }

      setFetchState({
        status: "success",
        snapshot: data.snapshot,
        history: data.history,
      });
      setLastRefreshed(
        format(new Date(data.snapshot.fetchedAt), "d MMM yyyy, h:mm a")
      );
    } catch (err) {
      setFetchState({
        status: "error",
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }, []);

  useEffect(() => {
    loadPrices();
  }, [loadPrices]);

  const isLoading =
    fetchState.status === "idle" || fetchState.status === "loading";

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Gold Price Comparison
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Live prices from 5 Indian &amp; international sources
            </p>
          </div>
          <RefreshButton
            onRefresh={loadPrices}
            loading={isLoading}
            lastRefreshed={lastRefreshed}
          />
        </div>

        {/* Loading skeleton */}
        {isLoading && (
          <div className="bg-gray-50 rounded-lg border border-gray-200 p-8 flex flex-col items-center gap-3">
            <svg
              className="animate-spin h-6 w-6 text-blue-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            <span className="text-sm text-gray-500">Fetching prices…</span>
          </div>
        )}

        {/* Error state */}
        {fetchState.status === "error" && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <p className="text-sm font-medium text-red-700">
              Failed to load prices
            </p>
            <p className="text-sm text-red-500 mt-1">{fetchState.message}</p>
            <button
              onClick={loadPrices}
              className="mt-4 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Success state */}
        {fetchState.status === "success" && (
          <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
            <PurityTabs
              activePurity={activePurity}
              onChange={setActivePurity}
            />
            <div className="p-4">
              <SourceRankTable
                rows={buildComparisonRows(fetchState.snapshot, activePurity)}
                purity={activePurity}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
