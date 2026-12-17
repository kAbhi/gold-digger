import { ComparisonRow, Purity, PURITIES, PriceSnapshot, SOURCE_META } from "@/types";

export function buildComparisonRows(
  snapshot: PriceSnapshot,
  purity: Purity
): ComparisonRow[] {
  // Collect only sources present in the snapshot
  const rows = SOURCE_META.filter((meta) => meta.id in snapshot.sources).map(
    (meta) => ({
      source: meta,
      prices: snapshot.sources[meta.id],
    })
  );

  // Sort ascending by price for the selected purity
  rows.sort((a, b) => a.prices[purity] - b.prices[purity]);

  return rows.map((row) => {
    const diffFromCheapest = {} as Record<Purity, number>;
    const pctDiffFromCheapest = {} as Record<Purity, number>;

    for (const p of PURITIES) {
      const cheapestForPurity = rows[0].prices[p];
      diffFromCheapest[p] = row.prices[p] - cheapestForPurity;
      pctDiffFromCheapest[p] =
        cheapestForPurity > 0
          ? (row.prices[p] - cheapestForPurity) / cheapestForPurity
          : 0;
    }

    return {
      source: row.source,
      prices: row.prices,
      diffFromCheapest,
      pctDiffFromCheapest,
    };
  });
}
