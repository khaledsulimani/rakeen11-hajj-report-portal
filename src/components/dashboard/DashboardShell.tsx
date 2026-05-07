import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/dashboard/LogoutButton";

interface DashboardShellProps {
  children: React.ReactNode;
  locale: string;
}

export default async function DashboardShell({
  children,
  locale,
}: DashboardShellProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let manager: { full_name: string; role_title: string } | null = null;
  if (user) {
    const { data } = await supabase
      .from("managers")
      .select("full_name, role_title")
      .eq("id", user.id)
      .single();
    manager = data;
  }

  const labels = {
    title: locale === "ar" ? "لوحة متابعة الشكاوي" : locale === "id" ? "Dasbor Pengaduan" : "Complaints Dashboard",
    settings: locale === "ar" ? "الإعدادات" : locale === "id" ? "Pengaturan" : "Settings",
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Top nav */}
      <header className="sticky top-0 z-40 bg-[#987C3E] shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">
          {/* Brand */}
          <Link
            href={`/${locale}/dashboard`}
            className="shrink-0"
            aria-label="Rakeen Dashboard"
          >
            <div className="bg-white p-1.5 rounded-md">
              <Image
                src="/rakeen-11.jpeg"
                alt="Rakeen 11"
                width={140}
                height={48}
                className="h-12 w-auto object-contain"
                priority
              />
            </div>
          </Link>
          <span className="text-white/40 text-sm hidden sm:block">|</span>
          <span className="text-white/80 text-sm hidden sm:block font-medium truncate">
            {labels.title}
          </span>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Manager info */}
          {manager && (
            <div className="flex flex-col items-end text-right leading-tight min-w-0">
              <span className="text-white text-xs sm:text-sm font-semibold truncate max-w-[120px] sm:max-w-none">
                {manager.full_name}
              </span>
              <span className="text-white/60 text-[10px] sm:text-xs truncate max-w-[120px] sm:max-w-none">{manager.role_title}</span>
            </div>
          )}

          {/* Settings */}
          <Link
            href={`/${locale}/dashboard/settings`}
            className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            title={labels.settings}
            aria-label={labels.settings}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </Link>

          {/* Logout */}
          <LogoutButton />
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
}
