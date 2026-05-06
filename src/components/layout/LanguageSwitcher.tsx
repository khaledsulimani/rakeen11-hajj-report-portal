"use client";

import { useRouter, usePathname, useParams } from "next/navigation";
import { useTransition } from "react";

const LOCALES = [
  { code: "ar", label: "ع" },
  { code: "en", label: "EN" },
  { code: "id", label: "ID" },
] as const;

export default function LanguageSwitcher() {
  const params = useParams();
  const locale = (params?.locale as string) ?? "ar";
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  function switchLocale(nextLocale: string) {
    if (nextLocale === locale) return;

    // Replace the locale segment in the current path
    const segments = pathname.split("/");
    // segments[0] = '', segments[1] = locale, rest = path
    segments[1] = nextLocale;
    const nextPath = segments.join("/") || "/";

    startTransition(() => {
      router.push(nextPath);
    });
  }

  return (
    <div className="flex items-center gap-1" aria-label="Language switcher">
      {LOCALES.map(({ code, label }) => (
        <button
          key={code}
          onClick={() => switchLocale(code)}
          disabled={isPending}
          className={`
            px-2 py-1 rounded text-sm font-semibold transition-colors
            ${
              locale === code
                ? "bg-white text-[#987C3E]"
                : "text-white/80 hover:text-white hover:bg-white/20"
            }
            disabled:opacity-50
          `}
          aria-current={locale === code ? "true" : undefined}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
