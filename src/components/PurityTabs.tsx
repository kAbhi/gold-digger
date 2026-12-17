"use client";

import { Purity, PURITIES, PURITY_LABELS } from "@/types";

interface PurityTabsProps {
  activePurity: Purity;
  onChange: (purity: Purity) => void;
}

export default function PurityTabs({ activePurity, onChange }: PurityTabsProps) {
  return (
    <div className="border-b border-gray-200 overflow-x-auto">
      <nav className="flex min-w-max" aria-label="Purity tabs">
        {PURITIES.map((purity) => {
          const isActive = purity === activePurity;
          return (
            <button
              key={purity}
              onClick={() => onChange(purity)}
              className={`flex-1 min-w-[7rem] px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                isActive
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
              aria-selected={isActive}
              role="tab"
            >
              {PURITY_LABELS[purity]}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
