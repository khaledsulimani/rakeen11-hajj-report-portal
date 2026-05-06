"use client";

import { useTransition } from "react";
import { useLocale } from "next-intl";
import { logout } from "@/lib/actions/auth";

export default function LogoutButton() {
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();

  function handleLogout() {
    startTransition(async () => {
      await logout(locale);
    });
  }

  return (
    <button
      onClick={handleLogout}
      disabled={isPending}
      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white/80
        hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
    >
      {isPending ? (
        <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
      ) : (
        <span className="text-base leading-none">↩</span>
      )}
      <span>
        {locale === "ar" ? "خروج" : locale === "id" ? "Keluar" : "Logout"}
      </span>
    </button>
  );
}
