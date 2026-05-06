import { getLocale } from "next-intl/server";
import Link from "next/link";
import Image from "next/image";
import LanguageSwitcher from "./LanguageSwitcher";

interface HeaderProps {
  showLanguageSwitcher?: boolean;
}

export default async function Header({ showLanguageSwitcher = true }: HeaderProps = {}) {
  const locale = await getLocale();

  return (
    <header
      className="sticky top-0 z-50 bg-[#987C3E] shadow-md"
      role="banner"
    >
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Logo / Brand */}
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2"
          aria-label="Rakeen — Home"
        >
          <div className="bg-white p-1.5 rounded-md">
            <Image
              src="/rakeen-11.jpeg"
              alt="Rakeen 11"
              width={160}
              height={56}
              className="h-14 w-auto object-contain"
              priority
            />
          </div>
        </Link>

        {/* Nav + Language */}
        <div className="flex items-center gap-3">
          <nav className="hidden sm:flex items-center gap-3" aria-label="Main navigation">
            <Link
              href={`/${locale}/track`}
              className="text-white/90 hover:text-white text-sm font-medium transition-colors"
            >
              {locale === "ar"
                ? "متابعة الشكوى"
                : locale === "id"
                ? "Lacak Pengaduan"
                : "Track Ticket"}
            </Link>
          </nav>
          {showLanguageSwitcher && <LanguageSwitcher />}
        </div>
      </div>
    </header>
  );
}
