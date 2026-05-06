"use client";

import { useState, useMemo, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getTicketDetail } from "@/lib/actions/manager";
import TicketDetailPanel from "./TicketDetailPanel";
import type { TicketWithRelations, TicketHistoryWithManager, TicketStatus, Location, Category } from "@/lib/types";

interface TicketsTableProps {
  initialTickets: TicketWithRelations[];
  locations: Location[];
  categories: Category[];
}

const STATUS_BADGE: Record<TicketStatus, { dot: string; text: string }> = {
  open: { dot: "bg-yellow-400", text: "text-yellow-700 bg-yellow-50 border-yellow-200" },
  in_progress: { dot: "bg-blue-400", text: "text-blue-700 bg-blue-50 border-blue-200" },
  resolved_pending_confirmation: { dot: "bg-green-500", text: "text-green-700 bg-green-50 border-green-200" },
  closed: { dot: "bg-gray-400", text: "text-gray-600 bg-gray-50 border-gray-200" },
};

export default function TicketsTable({
  initialTickets,
  locations,
  categories,
}: TicketsTableProps) {
  const t = useTranslations();
  const locale = useLocale();

  // ── Local tickets state (optimistic updates) ──────────────
  const [tickets, setTickets] = useState(initialTickets);

  // ── Filters ────────────────────────────────────────────────
  const [filterStatus, setFilterStatus] = useState<TicketStatus | "all">("all");
  const [filterLocation, setFilterLocation] = useState("all");
  const [search, setSearch] = useState("");

  // ── Detail panel state ────────────────────────────────────
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [panelHistory, setPanelHistory] = useState<TicketHistoryWithManager[]>([]);
  const [isLoadingHistory, startLoadingHistory] = useTransition();

  // ── Helpers ───────────────────────────────────────────────
  function name(item: { name_ar: string; name_en: string; name_id: string }) {
    if (locale === "ar") return item.name_ar;
    if (locale === "id") return item.name_id;
    return item.name_en;
  }

  // ── Stats ─────────────────────────────────────────────────
  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter((t) => t.status === "open").length,
    in_progress: tickets.filter((t) => t.status === "in_progress").length,
    resolved: tickets.filter((t) => t.status === "resolved_pending_confirmation").length,
    closed: tickets.filter((t) => t.status === "closed").length,
  }), [tickets]);

  // ── Filtered list ─────────────────────────────────────────
  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (filterStatus !== "all" && t.status !== filterStatus) return false;
      if (filterLocation !== "all" && t.location.slug !== filterLocation) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const inRef = t.reference_no.toLowerCase().includes(q);
        const inName = t.pilgrim_name?.toLowerCase().includes(q) ?? false;
        if (!inRef && !inName) return false;
      }
      return true;
    });
  }, [tickets, filterStatus, filterLocation, search]);

  // ── Open panel ────────────────────────────────────────────
  function openPanel(ticketId: string) {
    setSelectedTicketId(ticketId);
    setPanelHistory([]);
    startLoadingHistory(async () => {
      const result = await getTicketDetail(ticketId);
      if (result.success) {
        setPanelHistory(result.history);
      }
    });
  }

  // ── Optimistic update callback ────────────────────────────
  function handleTicketUpdated(updated: TicketWithRelations) {
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  const selectedTicket = selectedTicketId
    ? (tickets.find((t) => t.id === selectedTicketId) ?? null)
    : null;

  // ── Labels ────────────────────────────────────────────────
  const allLabel = locale === "ar" ? "الكل" : locale === "id" ? "Semua" : "All";
  const searchPlaceholder =
    locale === "ar"
      ? "بحث برقم الشكوى أو اسم الحاج..."
      : locale === "id"
      ? "Cari nomor referensi atau nama jamaah..."
      : "Search by reference or pilgrim name...";
  const noResultsLabel = t("dashboard.noTickets");

  const statCards = [
    { label: locale === "ar" ? "إجمالي" : "Total", count: stats.total, color: "bg-gray-100 text-gray-700", ring: "ring-gray-200" },
    { label: locale === "ar" ? "مفتوحة" : "Open", count: stats.open, color: "bg-yellow-100 text-yellow-700", ring: "ring-yellow-200" },
    { label: locale === "ar" ? "قيد المعالجة" : "In Progress", count: stats.in_progress, color: "bg-blue-100 text-blue-700", ring: "ring-blue-200" },
    { label: locale === "ar" ? "بانتظار التأكيد" : "Pending Confirm", count: stats.resolved, color: "bg-green-100 text-green-700", ring: "ring-green-200" },
    { label: locale === "ar" ? "مغلقة" : "Closed", count: stats.closed, color: "bg-gray-100 text-gray-500", ring: "ring-gray-200" },
  ];

  return (
    <div>
      {/* ── Stats bar ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        {statCards.map((card) => (
          <div
            key={card.label}
            className={`${card.color} ring-1 ${card.ring} rounded-xl px-4 py-3 flex flex-col`}
          >
            <span className="text-2xl font-bold">{card.count}</span>
            <span className="text-xs font-medium mt-0.5 opacity-80">{card.label}</span>
          </div>
        ))}
      </div>

      {/* ── Filter bar ────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 mb-4 flex flex-wrap gap-3 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <span className="absolute inset-y-0 start-3 flex items-center text-gray-400 pointer-events-none text-sm">
            🔍
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full ps-8 pe-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#987C3E] focus:ring-1 focus:ring-[#987C3E] bg-white"
          />
        </div>

        {/* Status filter */}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as TicketStatus | "all")}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#987C3E] bg-white min-w-36"
        >
          <option value="all">{locale === "ar" ? "كل الحالات" : "All Statuses"}</option>
          <option value="open">{t("status.open")}</option>
          <option value="in_progress">{t("status.in_progress")}</option>
          <option value="resolved_pending_confirmation">{t("status.resolved_pending_confirmation")}</option>
          <option value="closed">{t("status.closed")}</option>
        </select>

        {/* Location filter */}
        <select
          value={filterLocation}
          onChange={(e) => setFilterLocation(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#987C3E] bg-white min-w-36"
        >
          <option value="all">{locale === "ar" ? "كل المواقع" : "All Locations"}</option>
          {locations.map((loc) => (
            <option key={loc.slug} value={loc.slug}>
              {name(loc)}
            </option>
          ))}
        </select>

        {/* Result count */}
        <span className="text-xs text-gray-400 whitespace-nowrap">
          {filtered.length} / {tickets.length}
        </span>
      </div>

      {/* ── Table ─────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {[
                  locale === "ar" ? "رقم الشكوى" : "Ref No",
                  locale === "ar" ? "الحالة" : "Status",
                  locale === "ar" ? "الموقع" : "Location",
                  locale === "ar" ? "نوع الشكوى" : "Category",
                  locale === "ar" ? "اسم الحاج" : "Pilgrim",
                  locale === "ar" ? "التاريخ" : "Date",
                ].map((col) => (
                  <th
                    key={col}
                    className="px-4 py-3 text-start text-xs font-semibold text-gray-500 uppercase tracking-wider"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-400 text-sm">
                    {noResultsLabel}
                  </td>
                </tr>
              ) : (
                filtered.map((ticket) => {
                  const badge = STATUS_BADGE[ticket.status];
                  return (
                    <tr
                      key={ticket.id}
                      onClick={() => openPanel(ticket.id)}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3">
                        <span className="font-mono font-semibold text-[#987C3E]">
                          {ticket.reference_no}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {t(`status.${ticket.status}`)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{name(ticket.location)}</td>
                      <td className="px-4 py-3 text-gray-700">{name(ticket.category)}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {ticket.pilgrim_name ?? (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {new Date(ticket.created_at).toLocaleDateString(locale, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="sm:hidden divide-y divide-gray-100">
          {filtered.length === 0 ? (
            <div className="px-4 py-12 text-center text-gray-400 text-sm">{noResultsLabel}</div>
          ) : (
            filtered.map((ticket) => {
              const badge = STATUS_BADGE[ticket.status];
              return (
                <button
                  key={ticket.id}
                  onClick={() => openPanel(ticket.id)}
                  className="w-full text-start px-4 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="font-mono font-bold text-[#987C3E]">
                      {ticket.reference_no}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${badge.text} shrink-0`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                      {t(`status.${ticket.status}`)}
                    </span>
                  </div>
                  <div className="flex gap-3 text-xs text-gray-500">
                    <span>{name(ticket.location)}</span>
                    <span>·</span>
                    <span>{name(ticket.category)}</span>
                    {ticket.pilgrim_name && (
                      <>
                        <span>·</span>
                        <span>{ticket.pilgrim_name}</span>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {new Date(ticket.created_at).toLocaleDateString(locale, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ── Detail panel ──────────────────────────────────── */}
      <TicketDetailPanel
        ticket={selectedTicket}
        history={panelHistory}
        isLoadingHistory={isLoadingHistory}
        onClose={() => setSelectedTicketId(null)}
        onUpdated={handleTicketUpdated}
      />
    </div>
  );
}
