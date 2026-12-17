/**
 * Fetcher for Dubai City of Gold rates.
 * Source: https://dubaicityofgold.com/
 *
 * The homepage shows a "Today's gold rate" table with prices in AED per gram
 * for the standard Dubai purities: 999 (24K), 995, 916 (22K), 750 (18K).
 *
 * Each AED price is multiplied by `aedToInr` to produce INR per gram.
 *
 * Typical HTML structure (approximate):
 *   <table class="gold-rate-table"> or a section labelled "Today's gold rate"
 *     <tr><td>24K</td><td>AED 290.xx</td></tr>
 *     <tr><td>22K</td><td>AED 266.xx</td></tr>
 *     <tr><td>18K</td><td>AED 218.xx</td></tr>
 *   </table>
 *
 * TODO: verify CSS selectors against the live page at https://dubaicityofgold.com/
 */

import { load } from "cheerio";
import type { SourcePrices } from "@/types";
import { derivePurities } from "@/lib/purity-utils";

/** Parse a price string like "AED 290.25" or "290.25" to a number */
function parsePrice(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const value = parseFloat(cleaned);
  if (isNaN(value) || value <= 0) {
    throw new Error(`[dubai] Could not parse price from: "${raw}"`);
  }
  return value;
}

/**
 * Fetches Dubai City of Gold rates and converts them to INR per gram.
 *
 * @param aedToInr - Current AED → INR exchange rate (from fetchVisaFx)
 */
export async function fetchDubai(aedToInr: number): Promise<SourcePrices> {
  const res = await fetch("https://dubaicityofgold.com/", {
    cache: "no-store",
    headers: {
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
  });

  if (!res.ok) {
    throw new Error(`[dubai] HTTP ${res.status} ${res.statusText}`);
  }

  const html = await res.text();
  const $ = load(html);

  let aed999PerGram: number | null = null;
  let aed995PerGram: number | null = null;
  let aed916PerGram: number | null = null;
  let aed750PerGram: number | null = null;

  // TODO: verify these selectors against the live page.
  // Dubai City of Gold has a table (or div section) titled "Today's gold rate".
  // We scan ALL table rows and match purity labels.
  $("table tr").each((_i, row) => {
    const cells = $(row).find("td");
    if (cells.length < 2) return;

    const label = $(cells[0]).text().trim().toLowerCase();

    // The price cell index may vary — try index 1 (ask price) first
    // Some tables have: Purity | Bid | Ask  — in that case use index 2
    const priceText =
      cells.length >= 3
        ? $(cells[2]).text().trim() || $(cells[1]).text().trim()
        : $(cells[1]).text().trim();

    try {
      const aedPrice = parsePrice(priceText);

      if (/999|24k/.test(label)) aed999PerGram = aedPrice;
      else if (/995/.test(label)) aed995PerGram = aedPrice;
      else if (/916|22k/.test(label)) aed916PerGram = aedPrice;
      else if (/750|18k/.test(label)) aed750PerGram = aedPrice;
    } catch {
      /* skip non-numeric rows */
    }
  });

  if (
    aed999PerGram === null &&
    aed995PerGram === null &&
    aed916PerGram === null &&
    aed750PerGram === null
  ) {
    throw new Error(
      "[dubai] Could not extract any gold price from the page — selector may need updating"
    );
  }

  // Convert whichever AED prices we found to INR
  const inr999 = aed999PerGram !== null ? aed999PerGram * aedToInr : null;
  const inr995 = aed995PerGram !== null ? aed995PerGram * aedToInr : null;
  const inr916 = aed916PerGram !== null ? aed916PerGram * aedToInr : null;
  const inr750 = aed750PerGram !== null ? aed750PerGram * aedToInr : null;

  // Derive from the highest purity available
  const baseValue = inr999 ?? inr995 ?? inr916 ?? inr750!;
  const basePurity = inr999 !== null
    ? "999"
    : inr995 !== null
    ? "995"
    : inr916 !== null
    ? "916"
    : "750";

  const derived = derivePurities(basePurity, baseValue);

  // Override with any directly scraped values (more accurate)
  if (inr999 !== null) derived["999"] = parseFloat(inr999.toFixed(2));
  if (inr995 !== null) derived["995"] = parseFloat(inr995.toFixed(2));
  if (inr916 !== null) derived["916"] = parseFloat(inr916.toFixed(2));
  if (inr750 !== null) derived["750"] = parseFloat(inr750.toFixed(2));

  return derived;
}
