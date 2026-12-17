/**
 * Fetches the current AED → INR exchange rate from the Visa FX API.
 *
 * API endpoint: https://www.visa.co.in/cmsapi/fx/rates
 * Key params: fromCurr=AED, toCurr=INR, amount=1, fee=0, exchangedate=MM/DD/YYYY
 *
 * The response JSON contains a `convertedAmount` field with the INR value.
 * Falls back to FALLBACK_RATE if the API call fails or returns an unexpected shape.
 *
 * NOTE: The exact field name should be verified against the live API response.
 *       The curl in the README uses fromCurr=INR&toCurr=AED — we reverse it here
 *       to get the AED→INR rate directly.
 */

const FALLBACK_RATE = 23.0;

function todayMDY(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

export async function fetchVisaFx(): Promise<number> {
  const date = todayMDY();
  const params = new URLSearchParams({
    amount: "1",
    fee: "0",
    fromCurr: "AED",
    toCurr: "INR",
    exchangedate: date,
    utcConvertedDate: date,
  });

  const url = `https://www.visa.co.in/cmsapi/fx/rates?${params.toString()}`;

  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: {
        accept: "application/json, text/plain, */*",
        referer:
          "https://www.visa.co.in/support/consumer/travel-support/exchange-rate-calculator.html",
      },
    });

    if (!res.ok) {
      console.error(`[visa-fx] HTTP ${res.status} — using fallback rate`);
      return FALLBACK_RATE;
    }

    // TODO: verify exact shape against the live API response.
    // Known candidates: `convertedAmount`, `fxRateWithAdditionalFee`, `benchmarkRate`
    const data = (await res.json()) as Record<string, unknown>;

    // The API returns the converted amount for 1 AED → INR
    const rate =
      data.convertedAmount ??
      data.fxRateWithAdditionalFee ??
      data.benchmarkRate;

    if (typeof rate === "number" && rate > 0) {
      return rate;
    }

    // Some responses wrap the value in a string
    if (typeof rate === "string") {
      const parsed = parseFloat(rate);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }

    console.error("[visa-fx] Unexpected response shape:", data);
    return FALLBACK_RATE;
  } catch (err) {
    console.error("[visa-fx] fetch error:", err);
    return FALLBACK_RATE;
  }
}
