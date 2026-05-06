import Link from "next/link";
import PublicShell from "@/components/layout/PublicShell";

export default function NotFound() {
  return (
    <PublicShell>
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="text-7xl font-black text-[#987C3E]/20 mb-2">404</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">
            الصفحة غير موجودة
          </h1>
          <p className="text-gray-500 text-sm mb-6">
            Page not found · Halaman tidak ditemukan
          </p>
          <Link
            href="/ar"
            className="inline-block bg-[#987C3E] hover:bg-[#7a6330] text-white font-semibold px-6 py-2.5 rounded-xl transition-colors text-sm"
          >
            العودة للرئيسية · Home
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
