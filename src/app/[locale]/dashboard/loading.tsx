// Dashboard loading state — shown while server fetches all tickets
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      {/* Page title skeleton */}
      <div className="h-7 bg-gray-200 rounded-lg animate-pulse w-56 mb-6" />

      {/* Stats bar skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="bg-gray-100 rounded-xl px-4 py-3 animate-pulse"
          >
            <div className="h-7 bg-gray-200 rounded w-10 mb-1" />
            <div className="h-3 bg-gray-200 rounded w-16" />
          </div>
        ))}
      </div>

      {/* Filter bar skeleton */}
      <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 mb-4 flex gap-3">
        <div className="flex-1 h-9 bg-gray-100 rounded-lg animate-pulse" />
        <div className="w-36 h-9 bg-gray-100 rounded-lg animate-pulse" />
        <div className="w-36 h-9 bg-gray-100 rounded-lg animate-pulse" />
      </div>

      {/* Table skeleton */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="border-b border-gray-200 px-4 py-3 flex gap-6 bg-gray-50">
          {[80, 110, 90, 100, 80, 70].map((w, i) => (
            <div
              key={i}
              className="h-3 bg-gray-200 rounded animate-pulse"
              style={{ width: w }}
            />
          ))}
        </div>
        {/* Rows */}
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div
            key={i}
            className="border-b border-gray-100 last:border-0 px-4 py-4 flex gap-6 items-center"
          >
            <div className="h-4 bg-gray-200 rounded animate-pulse w-16" />
            <div className="h-5 bg-gray-100 rounded-full animate-pulse w-24" />
            <div className="h-4 bg-gray-100 rounded animate-pulse w-20" />
            <div className="h-4 bg-gray-100 rounded animate-pulse w-24" />
            <div className="h-4 bg-gray-100 rounded animate-pulse w-20" />
            <div className="h-4 bg-gray-100 rounded animate-pulse w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
