import { createClient } from "@/lib/supabase/server";
import DashboardShell from "@/components/dashboard/DashboardShell";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // No session → login page; render a plain centered wrapper with header + footer
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header showLanguageSwitcher={false} />
        <div className="flex-1 flex items-center justify-center">
          {children}
        </div>
        <Footer />
      </div>
    );
  }

  return <DashboardShell locale={locale}>{children}</DashboardShell>;
}
