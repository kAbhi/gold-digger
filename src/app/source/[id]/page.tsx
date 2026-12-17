"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { PriceHistory, SourceId, SOURCE_META, SourceMeta } from "@/types";
import AllPuritiesTable from "@/components/AllPuritiesTable";
import PriceHistoryChart from "@/components/PriceHistoryChart";

const SOURCE_IDS: SourceId[] = ["ibja", "bhima", "kalyan", "tanishq", "dubai"];

function isValidSourceId(id: string): id is SourceId {
  return (SOURCE_IDS as string[]).includes(id);
}

function SourceDetailContent() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";

  const [history, setHistory] = useState<PriceHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isValidSourceId(id)) {
      setLoading(false);
      return;
    }

    fetch("/api/history")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<PriceHistory>;
      })
      .then((data) => {
        setHistory(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
        setLoading(false);
      });
  }, [id]);

  // Unknown source ID
  if (!loading && !isValidSourceId(id)) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-gray-500 mb-4">
          Source not found:{" "}
          <code className="bg-gray-100 px-1 rounded">{id}</code>
        </p>
        <Link href="/" className="text-blue-600 hover:underline">
          ← Back to comparison
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-gray-400 animate-pulse">Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-red-500 mb-4">Failed to load history: {error}</p>
        <Link href="/" className="text-blue-600 hover:underline">
          ← Back to comparison
        </Link>
      </div>
    );
  }

  // At this point id is guaranteed to be a valid SourceId
  const validId = id as SourceId;
  const sourceMeta = SOURCE_META.find((s): s is SourceMeta => s.id === validId)!;
  const snapshots = history?.snapshots ?? [];
  const latestSnapshot = [...snapshots]
    .reverse()
    .find((s) => s.sources[validId] !== undefined);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back link */}
      <Link
        href="/"
        className="text-sm text-blue-600 hover:underline mb-6 inline-block"
      >
        ← Back to comparison
      </Link>

      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{sourceMeta.name}</h1>
        <a
          href={sourceMeta.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 text-lg"
          title={`Visit ${sourceMeta.name}`}
        >
          ↗
        </a>
      </div>

      {/* Latest prices */}
      <section className="bg-gray-50 rounded-lg p-4 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Latest Prices</h2>
        {latestSnapshot ? (
          <AllPuritiesTable prices={latestSnapshot.sources[validId]} />
        ) : (
          <p className="text-sm text-gray-400">
            No data available for this source yet — check back after the next
            refresh.
          </p>
        )}
      </section>

      {/* Price history chart */}
      <section className="bg-gray-50 rounded-lg p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Price History</h2>
        <PriceHistoryChart snapshots={snapshots} sourceId={validId} />
      </section>
    </div>
  );
}

export default function SourceDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-12 text-center">
          <p className="text-gray-400 animate-pulse">Loading…</p>
        </div>
      }
    >
      <SourceDetailContent />
    </Suspense>
  );
}
