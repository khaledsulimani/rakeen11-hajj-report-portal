import { Suspense } from "react";
import { getTickets } from "@/lib/actions/manager";
import { createClient } from "@/lib/supabase/server";
import TicketsTable from "@/components/dashboard/TicketsTable";
import type { Location, Category } from "@/lib/types";

// Allow full-page streaming — don't wait for all data before sending HTML
export const dynamic = "force-dynamic";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const supabase = await createClient();

  const [ticketsResult, { data: locations }, { data: categories }] =
    await Promise.all([
      getTickets(),
      supabase.from("locations").select("*").order("created_at", { ascending: true }),
      supabase.from("categories").select("*").eq("is_active", true).order("sort_order", { ascending: true }),
    ]);

  const tickets = ticketsResult.success ? ticketsResult.tickets : [];

  const pageTitle =
    locale === "ar"
      ? "لوحة متابعة الشكاوي"
      : locale === "id"
      ? "Dasbor Pengaduan"
      : "Complaints Dashboard";

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-800 mb-6">{pageTitle}</h1>
      <Suspense
        fallback={
          <div className="bg-white rounded-xl border border-gray-200 px-6 py-12 text-center text-sm text-gray-400 animate-pulse">
            Loading tickets…
          </div>
        }
      >
        <TicketsTable
          initialTickets={tickets}
          locations={(locations ?? []) as Location[]}
          categories={(categories ?? []) as Category[]}
        />
      </Suspense>
    </div>
  );
}

