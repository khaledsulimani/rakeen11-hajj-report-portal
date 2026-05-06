import { createClient } from "@/lib/supabase/server";
import ComplaintWizard from "@/components/pilgrim/ComplaintWizard";
import PublicShell from "@/components/layout/PublicShell";
import type { Location, Category } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createClient();

  const { data: locations } = await supabase
    .from("locations")
    .select("*")
    .order("created_at", { ascending: true });

  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  return (
    <PublicShell>
      <ComplaintWizard
        locations={(locations ?? []) as Location[]}
        categories={(categories ?? []) as Category[]}
      />
    </PublicShell>
  );
}
