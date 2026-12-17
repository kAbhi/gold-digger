/**
 * Fetcher for Tanishq gold rates.
 * Source: https://www.tanishq.co.in/gold-rate.html
 *
 * The page renders a gold rate table with purity rows and INR prices.
 * Prices may be per gram or per 10 grams — we normalise to per gram.
 *
 * Typical HTML structure (approximate):
 *   <table class="gold-rate-table">
 *     <tr><th>Purity</th><th>Rate per gram</th></tr>
 *     <tr><td>24K</td><td>₹7,xxx</td></tr>
 *     <tr><td>22K</td><td>₹6,xxx</td></tr>
 *     <tr><td>18K</td><td>₹5,xxx</td></tr>
 *   </table>
 *
 * TODO: verify CSS selectors and price-per-unit against the live page.
 */

import { load } from "cheerio";
import type { SourcePrices } from "@/types";
import { derivePurities } from "@/lib/purity-utils";

/** Parse a price string like "₹7,200.00" or "7200.00" to a number */
function parsePrice(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const value = parseFloat(cleaned);
  if (isNaN(value) || value <= 0) {
    throw new Error(`[tanishq] Could not parse price from: "${raw}"`);
  }
  return value;
}

export async function fetchTanishq(): Promise<SourcePrices> {
  const res = await fetch("https://www.tanishq.co.in/gold-rate.html", {
    cache: "no-store",
    headers: {
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      referer: "https://www.tanishq.co.in/",
    },
  });

  if (!res.ok) {
    throw new Error(`[tanishq] HTTP ${res.status} ${res.statusText}`);
  }

  const html = await res.text();
  const $ = load(html);

  let price999PerGram: number | null = null;
  let price916PerGram: number | null = null;
  let price750PerGram: number | null = null;

  // TODO: verify these selectors against the live page.
  // Tanishq's page may use class names like "gold-rate", "rate-table", or similar.
  // The search covers both table rows and div-based layouts.
  const rows = $("table tr, .gold-rate-row, .rate-row");

  rows.each((_i, row) => {
    const cells = $(row).find("td, .rate-cell, .rate-value");
    if (cells.length < 2) return;

    const label = $(cells[0]).text().trim().toLowerCase();
    const priceText = $(cells[1]).text().trim();

    if (/999|24k/.test(label)) {
      try {
        const raw = parsePrice(priceText);
        // If the value looks like a per-10g price (> 50000), divide by 10
        price999PerGram = raw > 50000 ? raw / 10 : raw;
      } catch {
        /* skip */
      }
    } else if (/916|22k/.test(label)) {
      try {
        const raw = parsePrice(priceText);
        price916PerGram = raw > 50000 ? raw / 10 : raw;
      } catch {
        /* skip */
      }
    } else if (/750|18k/.test(label)) {
      try {
        const raw = parsePrice(priceText);
        price750PerGram = raw > 50000 ? raw / 10 : raw;
      } catch {
        /* skip */
      }
    }
  });

  // Also try JSON-LD or script tags that may embed rate data
  if (price999PerGram === null && price916PerGram === null) {
    $("script[type='application/ld+json'], script:not([src])").each((_i, el) => {
      const content = $(el).html() ?? "";
      // Look for patterns like "24K":"7200" or "999":"7200"
      const match999 = content.match(/(?:24[Kk]|999)["\s:,]+([0-9]{4,6}(?:\.[0-9]+)?)/);
      const match916 = content.match(/(?:22[Kk]|916)["\s:,]+([0-9]{4,6}(?:\.[0-9]+)?)/);
      const match750 = content.match(/(?:18[Kk]|750)["\s:,]+([0-9]{4,6}(?:\.[0-9]+)?)/);

      if (match999 && price999PerGram === null) {
        const v = parseFloat(match999[1]);
        if (!isNaN(v) && v > 0) price999PerGram = v > 50000 ? v / 10 : v;
      }
      if (match916 && price916PerGram === null) {
        const v = parseFloat(match916[1]);
        if (!isNaN(v) && v > 0) price916PerGram = v > 50000 ? v / 10 : v;
      }
      if (match750 && price750PerGram === null) {
        const v = parseFloat(match750[1]);
        if (!isNaN(v) && v > 0) price750PerGram = v > 50000 ? v / 10 : v;
      }
    });
  }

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
    "[tanishq] Could not extract any gold price from the page — selector may need updating"
  );
}
