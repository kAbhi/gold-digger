/**
 * Fetcher for Bhima Gold rates.
 * Source: https://www.bhimagold.com/gold-rates
 *
 * The page shows a gold rate table with purity rows and INR per gram prices.
 * Published purities typically include 916 (22K) and sometimes 999 (24K).
 * Prices are usually shown per gram directly.
 *
 * TODO: verify CSS selectors against the live page at https://www.bhimagold.com/gold-rates
 */

import { load } from "cheerio";
import type { SourcePrices } from "@/types";
import { derivePurities } from "@/lib/purity-utils";

/** Parse a price string like "₹7,200.00" or "7200.00" to a number */
function parsePrice(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const value = parseFloat(cleaned);
  if (isNaN(value) || value <= 0) {
    throw new Error(`[bhima] Could not parse price from: "${raw}"`);
  }
  return value;
}

export async function fetchBhima(): Promise<SourcePrices> {
  const res = await fetch("https://www.bhimagold.com/gold-rates", {
    cache: "no-store",
    headers: {
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
  });

  if (!res.ok) {
    throw new Error(`[bhima] HTTP ${res.status} ${res.statusText}`);
  }

  const html = await res.text();
  const $ = load(html);

  let price999PerGram: number | null = null;
  let price916PerGram: number | null = null;
  let price750PerGram: number | null = null;

  // TODO: verify these selectors against the live page.
  // Bhima Gold typically renders a table like:
  //   | Purity | Rate per gram |
  //   | 24K (999) | ₹7,xxx |
  //   | 22K (916) | ₹6,xxx |
  //   | 18K (750) | ₹5,xxx |
  //
  // The table may have class names like "gold-rate-table" or be inside a section.

  $("table tr, .gold-rate-table tr, .rate-table tr").each((_i, row) => {
    const cells = $(row).find("td");
    if (cells.length < 2) return;

    const label = $(cells[0]).text().trim().toLowerCase();
    const priceCell = $(cells[1]).text().trim();

    if (/999|24k/.test(label)) {
      try {
        const raw = parsePrice(priceCell);
        // Bhima rates are typically per gram; if the value looks like per-10g (> 50000), divide
        price999PerGram = raw > 50000 ? raw / 10 : raw;
      } catch {
        /* skip */
      }
    } else if (/916|22k/.test(label)) {
      try {
        const raw = parsePrice(priceCell);
        price916PerGram = raw > 50000 ? raw / 10 : raw;
      } catch {
        /* skip */
      }
    } else if (/750|18k/.test(label)) {
      try {
        const raw = parsePrice(priceCell);
        price750PerGram = raw > 50000 ? raw / 10 : raw;
      } catch {
        /* skip */
      }
    }
  });

  // Prefer deriving from the highest purity we could find
  if (price999PerGram !== null) {
    const derived = derivePurities("999", price999PerGram);
    if (price916PerGram !== null) derived["916"] = price916PerGram;
    if (price750PerGram !== null) derived["750"] = price750PerGram;
    return derived;
  }

  if (price916PerGram !== null) {
    const derived = derivePurities("916", price916PerGram);
    if (price750PerGram !== null) derived["750"] = price750PerGram;
    return derived;
  }

  if (price750PerGram !== null) {
    return derivePurities("750", price750PerGram);
  }

  throw new Error(
    "[bhima] Could not extract any gold price from the page — selector may need updating"
  );
}
