import type { Purity, SourcePrices } from "@/types";

const PURITY_VALUES: Record<Purity, number> = {
  "999": 999,
  "995": 995,
  "916": 916,
  "750": 750,
};

/**
 * Given a known price at `basePurity`, derive prices for all 4 purities using
 * the proportional formula:  price_X = basePrice × (X / basePurity)
 *
 * All prices are assumed to be in INR per gram.
 */
export function derivePurities(
  basePurity: Purity,
  basePrice: number
): SourcePrices {
  const base = PURITY_VALUES[basePurity];
  return {
    "999": parseFloat(((basePrice * 999) / base).toFixed(2)),
    "995": parseFloat(((basePrice * 995) / base).toFixed(2)),
    "916": parseFloat(((basePrice * 916) / base).toFixed(2)),
    "750": parseFloat(((basePrice * 750) / base).toFixed(2)),
  };
}
