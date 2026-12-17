import { NextResponse } from "next/server";
import type { PriceSnapshot, SourceId, SourcePrices } from "@/types";
import { fetchVisaFx } from "@/lib/fetchers/visa-fx";
import { fetchIbja } from "@/lib/fetchers/ibja";
import { fetchBhima } from "@/lib/fetchers/bhima";
import { fetchKalyan } from "@/lib/fetchers/kalyan";
import { fetchTanishq } from "@/lib/fetchers/tanishq";
import { fetchDubai } from "@/lib/fetchers/dubai";
import { appendSnapshot, readHistory } from "@/lib/github-storage";

export async function GET() {
  try {
    const aedToInr = await fetchVisaFx();

    const [ibjaResult, bhimaResult, kalyanResult, tanishqResult, dubaiResult] =
      await Promise.allSettled([
        fetchIbja(),
        fetchBhima(),
        fetchKalyan(),
        fetchTanishq(),
        fetchDubai(aedToInr),
      ]);

    const sourceEntries: Array<[SourceId, SourcePrices]> = [];

    const results: Array<[SourceId, PromiseSettledResult<SourcePrices>]> = [
      ["ibja", ibjaResult],
      ["bhima", bhimaResult],
      ["kalyan", kalyanResult],
      ["tanishq", tanishqResult],
      ["dubai", dubaiResult],
    ];

    for (const [id, result] of results) {
      if (result.status === "fulfilled") {
        sourceEntries.push([id, result.value]);
      } else {
        console.error(`[prices] Source "${id}" failed:`, result.reason);
      }
    }

    if (sourceEntries.length === 0) {
      return NextResponse.json({ error: "All sources failed" }, { status: 503 });
    }

    const snapshot: PriceSnapshot = {
      fetchedAt: new Date().toISOString(),
      aedToInr,
      sources: Object.fromEntries(sourceEntries) as Record<SourceId, SourcePrices>,
    };

    // Persist the snapshot; if storage fails (e.g. missing GitHub env vars),
    // log the error but still return the scraped data to the client.
    let history = { snapshots: [snapshot] };
    try {
      await appendSnapshot(snapshot);
      history = await readHistory();
    } catch (storageErr) {
      console.error("[prices] Storage error (snapshot not persisted):", storageErr);
    }

    return NextResponse.json({ snapshot, history });
  } catch (err) {
    console.error("[prices] Unhandled error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
