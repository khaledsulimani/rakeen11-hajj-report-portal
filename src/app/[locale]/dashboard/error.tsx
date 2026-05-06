"use client";

import { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[dashboard] Error:", error);
  }, [error]);

  return (
    <div className="flex items-center justify-center py-24">
      <div className="text-center max-w-sm">
        <div className="text-5xl mb-4">⚠️</div>
        <h2 className="text-lg font-bold text-gray-800 mb-2">
          تعذّر تحميل البيانات · Failed to load data
        </h2>
        {error.digest && (
          <p className="text-xs text-gray-400 mb-4 font-mono">
            Error ID: {error.digest}
          </p>
        )}
        <button
          onClick={reset}
          className="bg-[#987C3E] hover:bg-[#7a6330] text-white font-semibold px-6 py-2.5 rounded-xl transition-colors text-sm"
        >
          إعادة المحاولة · Retry
        </button>
      </div>
    </div>
  );
}
