/**
 * Fetcher for Kalyan Jewellers gold rates.
 * Source: POST https://www.kalyanjewellers.net/kalyan_gold_rates/ajax/get_rate
 *
 * Uses a JSON API (XHR endpoint) with form-encoded body.
 * Request body: countryId=1&stateId=8&cityId=40  (Bangalore)
 *
 * The JSON response typically contains gold rates per purity.
 * Expected shape (approximate — verify against live response):
 * {
 *   "gold_rate": [
 *     { "purity": "24K", "rate": "7250" },   // per gram or per 10g
 *     { "purity": "22K", "rate": "6641" },
 *     ...
 *   ]
 * }
 *
 * TODO: verify exact JSON response shape by calling the endpoint and logging the raw body.
 */

import type { SourcePrices } from "@/types";
import { derivePurities } from "@/lib/purity-utils";

/** Parse a numeric price from a string or number value */
function toNumber(val: unknown): number {
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const n = parseFloat(val.replace(/[^0-9.]/g, ""));
    if (!isNaN(n)) return n;
  }
  throw new Error(`[kalyan] Cannot parse numeric value from: ${JSON.stringify(val)}`);
}

export async function fetchKalyan(): Promise<SourcePrices> {
  const res = await fetch(
    "https://www.kalyanjewellers.net/kalyan_gold_rates/ajax/get_rate",
    {
      method: "POST",
      cache: "no-store",
      headers: {
        "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
        "x-requested-with": "XMLHttpRequest",
        accept: "application/json, text/javascript, */*; q=0.01",
        origin: "https://www.kalyanjewellers.net",
        referer:
          "https://www.kalyanjewellers.net/kalyan_gold_rates/gold-rate/todays-gold-rate-in-bangalore",
        "user-agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      body: "countryId=1&stateId=8&cityId=40",
    }
  );

  if (!res.ok) {
    throw new Error(`[kalyan] HTTP ${res.status} ${res.statusText}`);
  }

  // TODO: log the raw JSON on first run to confirm the actual shape
  const data = (await res.json()) as Record<string, unknown>;

  let price999PerGram: number | null = null;
  let price916PerGram: number | null = null;
  let price750PerGram: number | null = null;

  // Strategy 1: array of rate objects (most likely format)
  const rateArray =
    (data.gold_rate as unknown[]) ??
    (data.rates as unknown[]) ??
    (data.data as unknown[]);

  if (Array.isArray(rateArray)) {
    for (const item of rateArray) {
      const entry = item as Record<string, unknown>;
      const purityLabel = String(entry.purity ?? entry.karat ?? entry.type ?? "").toLowerCase();
      // Rate may be per gram or per 10g; heuristically if > 50000 it's per 10g
      const rawRate = entry.rate ?? entry.price ?? entry.amount;

      try {
        const rate = toNumber(rawRate);
        const perGram = rate > 50000 ? rate / 10 : rate;

        if (/999|24k/.test(purityLabel)) price999PerGram = perGram;
        else if (/916|22k/.test(purityLabel)) price916PerGram = perGram;
        else if (/750|18k/.test(purityLabel)) price750PerGram = perGram;
      } catch {
        /* skip unparseable entries */
      }
    }
  } else {
    // Strategy 2: flat object with purity keys
    // e.g. { "24K": "7250", "22K": "6641", "18K": "5438" }
    for (const [key, val] of Object.entries(data)) {
      const k = key.toLowerCase();
      try {
        const rate = toNumber(val);
        const perGram = rate > 50000 ? rate / 10 : rate;

        if (/999|24k/.test(k)) price999PerGram = perGram;
        else if (/916|22k/.test(k)) price916PerGram = perGram;
        else if (/750|18k/.test(k)) price750PerGram = perGram;
      } catch {
        /* skip */
      }
    }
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
    `[kalyan] Could not extract any gold price — response shape: ${JSON.stringify(data).slice(0, 200)}`
  );
}
