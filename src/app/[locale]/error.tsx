"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log to console in development; swap for a real error reporting service in production
    console.error("[hajj-portal] Unhandled error:", error);
  }, [error]);

  return (
    <div className="min-h-[50vh] flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="text-5xl mb-4">⚠️</div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">
          حدث خطأ غير متوقع
          <br />
          <span className="text-base font-normal text-gray-500">
            An unexpected error occurred
          </span>
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          {error.digest ? (
            <span className="font-mono text-xs text-gray-400">
              Error ID: {error.digest}
            </span>
          ) : null}
        </p>
        <button
          onClick={reset}
          className="bg-[#987C3E] hover:bg-[#7a6330] text-white font-semibold px-6 py-2.5 rounded-xl transition-colors text-sm"
        >
          حاول مجدداً · Try again
        </button>
      </div>
    </div>
  );
}
