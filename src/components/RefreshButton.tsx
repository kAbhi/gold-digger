"use client";

interface RefreshButtonProps {
  onRefresh: () => void;
  loading: boolean;
  lastRefreshed: string | null;
}

export default function RefreshButton({
  onRefresh,
  loading,
  lastRefreshed,
}: RefreshButtonProps) {
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={onRefresh}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? (
          <>
            <svg
              className="animate-spin h-4 w-4 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Refreshing...
          </>
        ) : (
          "Refresh Prices"
        )}
      </button>
      {lastRefreshed && (
        <span className="text-xs text-gray-500">
          Last refreshed: {lastRefreshed}
        </span>
      )}
    </div>
  );
}
