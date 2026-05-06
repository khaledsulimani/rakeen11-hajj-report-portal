"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getTicketByRef } from "@/lib/actions/track-ticket";
import { closeTicket } from "@/lib/actions/track-ticket";
import type { TicketWithRelations, TicketHistoryWithManager, TicketStatus } from "@/lib/types";

// ── Status badge ──────────────────────────────────────────────
const STATUS_COLORS: Record<TicketStatus, string> = {
  open: "bg-yellow-100 text-yellow-800 border-yellow-200",
  in_progress: "bg-blue-100 text-blue-800 border-blue-200",
  resolved_pending_confirmation: "bg-green-100 text-green-800 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
};

function StatusBadge({ status, label }: { status: TicketStatus; label: string }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLORS[status]}`}
    >
      {label}
    </span>
  );
}

// ── History timeline ──────────────────────────────────────────
function HistoryTimeline({
  history,
  statusT,
}: {
  history: TicketHistoryWithManager[];
  statusT: (key: string) => string;
}) {
  if (!history.length) return null;

  return (
    <div className="mt-4">
      <div className="space-y-3">
        {history.map((h) => (
          <div
            key={h.id}
            className="flex gap-3 text-xs text-gray-500"
          >
            <div className="flex-shrink-0 mt-0.5 w-2 h-2 rounded-full bg-[#987C3E] mt-1.5" />
            <div>
              <span className="font-medium text-gray-700">
                {statusT(h.new_status)}
              </span>
              {h.comment && (
                <span className="text-gray-500"> — {h.comment}</span>
              )}
              <div className="text-gray-400 mt-0.5">
                {new Date(h.changed_at).toLocaleString()}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main TrackPage ────────────────────────────────────────────
export default function TrackPage() {
  const t = useTranslations();
  const locale = useLocale();

  const [ref, setRef] = useState("");
  const [refError, setRefError] = useState("");
  const [ticket, setTicket] = useState<TicketWithRelations | null>(null);
  const [history, setHistory] = useState<TicketHistoryWithManager[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [closeError, setCloseError] = useState("");
  const [closedSuccess, setClosedSuccess] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSearching, startSearch] = useTransition();
  const [isClosing, startClose] = useTransition();

  function name(item: { name_ar: string; name_en: string; name_id: string }) {
    if (locale === "ar") return item.name_ar;
    if (locale === "id") return item.name_id;
    return item.name_en;
  }

  function validateRef(value: string) {
    const upper = value.toUpperCase().trim();
    return /^[MAN]-\d{4}$/.test(upper);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const upper = ref.toUpperCase().trim();

    if (!validateRef(upper)) {
      setRefError(
        locale === "ar"
          ? 'صيغة غير صحيحة. مثال: M-1234'
          : locale === "id"
          ? 'Format tidak valid. Contoh: M-1234'
          : 'Invalid format. Example: M-1234'
      );
      return;
    }

    setRefError("");
    setTicket(null);
    setHistory([]);
    setNotFound(false);
    setSearchError("");
    setClosedSuccess(false);

    startSearch(async () => {
      const result = await getTicketByRef({ reference_no: upper });
      if (result.success) {
        setTicket(result.ticket);
        setHistory(result.history);
      } else if (result.rateLimited) {
        setSearchError(result.error);
      } else {
        setNotFound(true);
      }
    });
  }

  function handleClose() {
    if (!ticket) return;
    setCloseError("");

    startClose(async () => {
      const result = await closeTicket({ reference_no: ticket.reference_no });
      if (result.success) {
        setClosedSuccess(true);
        setShowConfirm(false);
        setTicket((prev) =>
          prev ? { ...prev, status: "closed" } : prev
        );
      } else {
        setCloseError(result.error);
        setShowConfirm(false);
      }
    });
  }

  const inputCls =
    "flex-1 px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#987C3E] focus:ring-1 focus:ring-[#987C3E] bg-white transition font-mono uppercase tracking-wider";

  return (
    <div className="py-8 px-4 max-w-lg mx-auto">
      {/* Title */}
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          {t("track.title")}
        </h1>
        <p className="text-gray-500 text-sm">{t("track.subtitle")}</p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSearch} className="mb-6">
        <div className="flex gap-2">
          <input
            type="text"
            value={ref}
            onChange={(e) => {
              setRef(e.target.value);
              setRefError("");
            }}
            placeholder={t("track.referencePlaceholder")}
            className={inputCls}
            maxLength={6}
            aria-label={t("track.referenceLabel")}
          />
          <button
            type="submit"
            disabled={isSearching}
            className="px-5 py-3 bg-[#987C3E] hover:bg-[#7a6330] disabled:opacity-60 text-white font-semibold rounded-xl transition-colors text-sm whitespace-nowrap"
          >
            {isSearching ? (
              <span className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin inline-block" />
            ) : (
              t("track.searchButton")
            )}
          </button>
        </div>
        {refError && <p className="text-red-500 text-xs mt-2">{refError}</p>}
      </form>

      {/* Search errors / rate limit */}
      {searchError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm mb-4">
          {searchError}
        </div>
      )}

      {/* Not found */}
      {notFound && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-amber-700 text-sm mb-4 text-center">
          {t("track.notFound")}
        </div>
      )}

      {/* Ticket card */}
      {ticket && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Reference header */}
          <div className="bg-[#987C3E] px-5 py-4 text-white">
            <p className="text-xs opacity-75 mb-0.5">{t("submission.referenceNumber")}</p>
            <p className="text-2xl font-bold font-mono tracking-widest">
              {ticket.reference_no}
            </p>
          </div>

          <div className="p-5 space-y-3">
            {/* Status */}
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-gray-500">{t("track.statusLabel")}</span>
              <StatusBadge
                status={ticket.status}
                label={t(`status.${ticket.status}`)}
              />
            </div>

            {/* Location */}
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-gray-500">{t("track.locationLabel")}</span>
              <span className="text-sm text-gray-800">{name(ticket.location)}</span>
            </div>

            {/* Category */}
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-gray-500">{t("track.categoryLabel")}</span>
              <span className="text-sm text-gray-800">{name(ticket.category)}</span>
            </div>

            {/* Submitted */}
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-gray-500">{t("track.submittedLabel")}</span>
              <span className="text-sm text-gray-800">
                {new Date(ticket.created_at).toLocaleDateString(locale, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>

            {/* Notes */}
            {ticket.notes && (
              <div className="pt-2 border-t border-gray-100">
                <p className="text-xs text-gray-400 mb-1">
                  {locale === "ar" ? "الوصف" : locale === "id" ? "Deskripsi" : "Description"}
                </p>
                <p className="text-sm text-gray-700 leading-relaxed">{ticket.notes}</p>
              </div>
            )}

            {/* History */}
            {history.length > 0 && (
              <div className="pt-2 border-t border-gray-100">
                <p className="text-xs font-medium text-gray-500 mb-2">
                  {locale === "ar" ? "سجل الحالة" : locale === "id" ? "Riwayat Status" : "Status History"}
                </p>
                <HistoryTimeline
                  history={history}
                  statusT={(key) => t(`status.${key as "open" | "in_progress" | "resolved_pending_confirmation" | "closed"}`)}
                />
              </div>
            )}

            {/* Closed success message */}
            {closedSuccess && (
              <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-green-700 text-sm text-center font-medium">
                {t("track.closedMessage")}
              </div>
            )}

            {/* Close error */}
            {closeError && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm">
                {closeError}
              </div>
            )}

            {/* Confirm resolution button */}
            {ticket.status === "resolved_pending_confirmation" && !closedSuccess && (
              <div className="pt-2 border-t border-gray-100">
                {!showConfirm ? (
                  <button
                    onClick={() => setShowConfirm(true)}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl transition-colors text-sm"
                  >
                    {t("track.confirmResolution")}
                  </button>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <p className="text-amber-800 text-sm mb-3 font-medium">
                      {t("track.confirmResolutionWarning")}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={handleClose}
                        disabled={isClosing}
                        className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl transition-colors text-sm"
                      >
                        {isClosing ? (
                          <span className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin inline-block" />
                        ) : (
                          t("track.confirmButton")
                        )}
                      </button>
                      <button
                        onClick={() => setShowConfirm(false)}
                        className="flex-1 bg-white border border-gray-300 text-gray-700 font-medium py-2.5 rounded-xl transition-colors text-sm hover:bg-gray-50"
                      >
                        {t("common.cancel")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
