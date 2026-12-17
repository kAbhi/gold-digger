/**
 * Fetcher for IBJA (India Bullion and Jewellers Association) gold rates.
 * Source: https://ibjarates.com/
 *
 * The page renders a table with gold fineness rows. The two most common
 * published purities are:
 *   - 999 fine (24K)  — price per 10 grams
 *   - 995 fine        — price per 10 grams
 *
 * We extract the per-10g prices, divide by 10 to get per-gram, then derive
 * the missing 916 and 750 purities using `derivePurities`.
 *
 * TODO: verify CSS selectors against the live page at https://ibjarates.com/
 */

import { load } from "cheerio";
import type { SourcePrices } from "@/types";
import { derivePurities } from "@/lib/purity-utils";

/** Parse a price string like "₹7,200.00" or "7200.00" to a number */
function parsePrice(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const value = parseFloat(cleaned);
  if (isNaN(value) || value <= 0) {
    throw new Error(`[ibja] Could not parse price from: "${raw}"`);
  }
  return value;
}

export async function fetchIbja(): Promise<SourcePrices> {
  const res = await fetch("https://ibjarates.com/", {
    cache: "no-store",
    headers: {
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
  });

  if (!res.ok) {
    throw new Error(`[ibja] HTTP ${res.status} ${res.statusText}`);
  }

  const html = await res.text();
  const $ = load(html);

  // TODO: verify this selector against the live page.
  // IBJA renders a rates table — rows contain the fineness label and ask/bid prices.
  // Common structure: table rows where the first <td> is the fineness (e.g. "999")
  // and subsequent <td>s contain bid and ask prices per 10g.
  let price999PerGram: number | null = null;
  let price995PerGram: number | null = null;

  $("table tr").each((_i, row) => {
    const cells = $(row).find("td");
    if (cells.length < 2) return;

    const label = $(cells[0]).text().trim();

    // Match rows that mention 999 or 995 fineness
    if (/999/.test(label)) {
      // The ask price (buy from IBJA) is typically the second or third cell
      // TODO: adjust cell index after inspecting live HTML
      const rawPrice = $(cells[2]).text().trim() || $(cells[1]).text().trim();
      try {
        price999PerGram = parsePrice(rawPrice) / 10;
      } catch {
        // try the next cell
        try {
          price999PerGram = parsePrice($(cells[1]).text().trim()) / 10;
        } catch {
          /* skip */
        }
      }
    } else if (/995/.test(label)) {
      const rawPrice = $(cells[2]).text().trim() || $(cells[1]).text().trim();
      try {
        price995PerGram = parsePrice(rawPrice) / 10;
      } catch {
        try {
          price995PerGram = parsePrice($(cells[1]).text().trim()) / 10;
        } catch {
          /* skip */
        }
      }
    }
  });

  if (price999PerGram === null && price995PerGram === null) {
    throw new Error(
      "[ibja] Could not extract any gold price from the page — selector may need updating"
    );
  }

  // Prefer deriving from 999; fall back to 995 if 999 is unavailable
  if (price999PerGram !== null) {
    const derived = derivePurities("999", price999PerGram);
    // If we also scraped 995 directly, prefer the scraped value
    if (price995PerGram !== null) {
      derived["995"] = price995PerGram;
    }
    return derived;
  }

  // Only 995 available
  return derivePurities("995", price995PerGram!);
}
