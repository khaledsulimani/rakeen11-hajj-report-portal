// Pilgrim home page loading state — shown while Supabase data loads
export default function Loading() {
  return (
    <div className="py-8 px-4 max-w-2xl mx-auto" aria-busy="true" aria-label="Loading">
      {/* Title skeleton */}
      <div className="text-center mb-8">
        <div className="h-7 bg-gray-200 rounded-lg animate-pulse w-48 mx-auto mb-2" />
        <div className="h-4 bg-gray-100 rounded animate-pulse w-64 mx-auto" />
      </div>

      {/* Location cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white border-2 border-gray-100 rounded-2xl p-6 flex flex-col items-center gap-3 animate-pulse"
          >
            <div className="w-12 h-12 bg-gray-200 rounded-full" />
            <div className="h-4 bg-gray-200 rounded w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
