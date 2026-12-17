import { SourcePrices, Purity } from "@/types";
import { PURITIES, PURITY_LABELS } from "@/types";

interface AllPuritiesTableProps {
  prices: SourcePrices;
}

function formatPrice(value: number): string {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AllPuritiesTable({ prices }: AllPuritiesTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-4 py-3 font-medium text-gray-500">Purity</th>
            <th className="px-4 py-3 font-medium text-gray-500 text-right">Price (₹/g)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {(PURITIES as readonly Purity[]).map((purity) => (
            <tr key={purity} className="bg-white hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 text-gray-700">{PURITY_LABELS[purity]}</td>
              <td className="px-4 py-3 text-right font-medium text-gray-900">
                {formatPrice(prices[purity])}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
