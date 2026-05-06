"use client";

import { useTranslations } from "next-intl";

interface Manager {
  name: string;
  role: string;
  phone: string;
}

interface Hotel {
  name: string;
  mapUrl: string;
}

interface HotelGroup {
  area: string;
  hotels: Hotel[];
}

export default function ContactsAndHotels() {
  const t = useTranslations("ContactsAndHotels");

  const managers = t.raw("managers") as Manager[];
  const hotelGroups = t.raw("hotelGroups") as HotelGroup[];

  const cardCls =
    "bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col";
  const headerCls =
    "border-t-4 border-[#987C3E] rounded-t-2xl px-4 py-3 md:px-5 md:py-4";
  const titleCls =
    "text-sm md:text-base font-bold text-gray-800";

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mt-6 md:mt-8">
      {/* ── Card 1: Managers ──────────────────────────────── */}
      <div className={cardCls}>
        <div className={headerCls}>
          <h3 className={titleCls}>{t("managersTitle")}</h3>
        </div>
        <div className="overflow-y-auto max-h-80 md:max-h-96 divide-y divide-gray-50 overscroll-contain">
          {managers.map((m, i) => (
            <div key={i} className="flex items-center justify-between gap-3 px-4 py-3 md:py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm md:text-base font-semibold text-gray-800 leading-snug">{m.name}</p>
                <p className="text-xs md:text-sm text-gray-500 mt-0.5 leading-snug">{m.role}</p>
              </div>
              <a
                href={`tel:${m.phone}`}
                className="shrink-0 min-h-[44px] flex items-center text-sm font-mono text-[#987C3E] hover:text-[#7a6330] active:text-[#7a6330] hover:underline transition-colors whitespace-nowrap px-1"
                dir="ltr"
              >
                {m.phone}
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* ── Card 2: Hotels ────────────────────────────────── */}
      <div className={cardCls}>
        <div className={headerCls}>
          <h3 className={titleCls}>{t("hotelsTitle")}</h3>
        </div>
        <div className="overflow-y-auto max-h-80 md:max-h-96 px-4 py-3 space-y-4 md:space-y-5 overscroll-contain">
          {hotelGroups.map((group, gi) => (
            <div key={gi}>
              <p className="text-xs font-bold text-[#987C3E] uppercase tracking-wide mb-2">
                {group.area}
              </p>
              <ul className="space-y-1">
                {group.hotels.map((hotel, hi) => (
                  <li
                    key={hi}
                    className="flex items-center justify-between gap-3 min-h-[44px]"
                  >
                    <span className="text-sm md:text-base text-gray-700 leading-snug">{hotel.name}</span>
                    <a
                      href={hotel.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 min-h-[44px] flex items-center text-blue-600 hover:text-blue-800 active:text-blue-800 underline text-sm whitespace-nowrap px-1"
                    >
                      {t("clickHere")}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
