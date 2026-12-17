export type Purity = "999" | "995" | "916" | "750";

export type SourceId = "ibja" | "bhima" | "kalyan" | "tanishq" | "dubai";

/** Prices in INR per gram, keyed by purity */
export type SourcePrices = Record<Purity, number>;

export type PriceSnapshot = {
  fetchedAt: string;
  aedToInr: number;
  sources: Record<SourceId, SourcePrices>;
};

export type PriceHistory = {
  snapshots: PriceSnapshot[];
};

export type SourceMeta = {
  id: SourceId;
  name: string;
  url: string;
};

export type ComparisonRow = {
  source: SourceMeta;
  prices: SourcePrices;
  diffFromCheapest: Record<Purity, number>;
  pctDiffFromCheapest: Record<Purity, number>;
};

export const SOURCE_META: SourceMeta[] = [
  {
    id: "ibja",
    name: "IBJA",
    url: "https://ibjarates.com/",
  },
  {
    id: "bhima",
    name: "Bhima Gold",
    url: "https://www.bhimagold.com/gold-rates",
  },
  {
    id: "kalyan",
    name: "Kalyan Jewellers",
    url: "https://www.kalyanjewellers.net/kalyan_gold_rates/gold-rate/todays-gold-rate-in-bangalore",
  },
  {
    id: "tanishq",
    name: "Tanishq",
    url: "https://www.tanishq.co.in/gold-rate.html",
  },
  {
    id: "dubai",
    name: "Dubai City of Gold",
    url: "https://dubaicityofgold.com/",
  },
];

export const PURITIES = ["999", "995", "916", "750"] as const;

export const PURITY_LABELS: Record<Purity, string> = {
  "999": "24K (999)",
  "995": "995",
  "916": "22K (916)",
  "750": "18K (750)",
};
